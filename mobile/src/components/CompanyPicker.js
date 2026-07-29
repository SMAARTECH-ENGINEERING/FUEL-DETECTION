import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Menu, Text } from 'react-native-paper';

import { fetchCompanies, selectCompany } from '../redux/slices/companyContextSlice';

// super_admin-only company switcher. Fetches the list once per session and
// lets the user swap companies at any time via the menu.
export default function CompanyPicker() {
  const dispatch = useDispatch();
  const [menuVisible, setMenuVisible] = useState(false);
  const companies = useSelector((state) => state.companyContext.companies);
  const status = useSelector((state) => state.companyContext.status);
  const error = useSelector((state) => state.companyContext.error);
  const selectedCompanyId = useSelector((state) => state.companyContext.selectedCompanyId);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchCompanies());
    }
  }, [status, dispatch]);

  const selectedCompany = companies.find((c) => c._id === selectedCompanyId);

  if (status === 'failed') {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
        <Button onPress={() => dispatch(fetchCompanies())}>Retry</Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <Button
            mode="outlined"
            icon="domain"
            onPress={() => setMenuVisible(true)}
            loading={status === 'loading'}
          >
            {selectedCompany ? selectedCompany.name : 'Select a company'}
          </Button>
        }
      >
        {companies.map((company) => (
          <Menu.Item
            key={company._id}
            title={company.name}
            onPress={() => {
              dispatch(selectCompany(company._id));
              setMenuVisible(false);
            }}
          />
        ))}
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    alignItems: 'flex-start',
  },
  errorText: {
    color: '#D32F2F',
    marginBottom: 8,
  },
});
