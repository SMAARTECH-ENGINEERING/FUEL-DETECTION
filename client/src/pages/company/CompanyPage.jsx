import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useSnackbar } from "notistack";
import { Box, Paper, Stack, Typography, Chip } from "@mui/material";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import CompanyForm from "@/components/company/CompanyForm";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import useAuth from "@/hooks/useAuth";
import { updateCurrentUser } from "@/redux/slices/authSlice";
import companyService from "@/services/companyService";

const SUBSCRIPTION_PLAN_LABELS = {
  trial: "Trial",
  basic: "Basic",
  pro: "Pro",
  enterprise: "Enterprise",
};

const CompanyPage = () => {
  const { user, hasPermission } = useAuth();
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const canUpdate = hasPermission("company:update");

  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(Boolean(user.company));

  const loadCompany = useCallback(async () => {
    if (!user.company) return;
    setLoading(true);
    try {
      const { data } = await companyService.getById(user.company);
      setCompany(data.company);
    } finally {
      setLoading(false);
    }
  }, [user.company]);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  const handleCreate = async (values) => {
    try {
      const { data } = await companyService.create(values);
      dispatch(updateCurrentUser({ company: data.company._id }));
      setCompany(data.company);
      enqueueSnackbar("Company created successfully", { variant: "success" });
    } catch (err) {
      enqueueSnackbar(err.message || "Could not create company", {
        variant: "error",
      });
    }
  };

  const handleUpdate = async (values) => {
    try {
      const { data } = await companyService.update(user.company, values);
      setCompany(data.company);
      enqueueSnackbar("Company updated successfully", { variant: "success" });
    } catch (err) {
      enqueueSnackbar(err.message || "Could not update company", {
        variant: "error",
      });
    }
  };

  if (!user.company) {
    return (
      <Stack spacing={3}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Set up your company
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This is a one-time step - once created, you&apos;ll be able to
            invite your team from the Users page.
          </Typography>
        </Box>
        <Paper variant="outlined" sx={{ p: 3, width: "100%" }}>
          <CompanyForm
            mode="create"
            initialValues={{}}
            onSubmit={handleCreate}
          />
        </Paper>
      </Stack>
    );
  }

  if (loading || !company) {
    return <LoadingSpinner label="Loading company profile..." />;
  }

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap={2}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Company
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Your company&apos;s profile and account details.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Chip
            icon={<ApartmentRoundedIcon />}
            label={
              SUBSCRIPTION_PLAN_LABELS[company.subscriptionPlan] ||
              company.subscriptionPlan
            }
            color="primary"
            variant="outlined"
          />
          <Chip
            label={company.isActive ? "Active" : "Deactivated"}
            color={company.isActive ? "success" : "default"}
          />
        </Stack>
      </Stack>

      <Paper variant="outlined" sx={{ p: 3, width: "100%" }}>
        {canUpdate ? (
          <CompanyForm
            mode="edit"
            initialValues={company}
            onSubmit={handleUpdate}
          />
        ) : (
          <Stack spacing={1.5}>
            <Typography variant="body2">
              <strong>Name:</strong> {company.name}
            </Typography>
            <Typography variant="body2">
              <strong>Email:</strong> {company.email}
            </Typography>
            <Typography variant="body2">
              <strong>Phone:</strong> {company.phone || "Not set"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              You don&apos;t have permission to edit this company&apos;s
              details.
            </Typography>
          </Stack>
        )}
      </Paper>
    </Stack>
  );
};

export default CompanyPage;
