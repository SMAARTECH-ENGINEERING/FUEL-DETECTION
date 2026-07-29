const Company = require("../models/company.model");
const { paginateQuery } = require("../utils/apiFeatures");

const create = (data) => Company.create(data);

const findById = (id) => Company.findById(id);

const updateById = (id, update) =>
  Company.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString) =>
  paginateQuery(Company, {
    queryString,
    searchableFields: ["name", "email"],
    sortDefault: "-createdAt",
  });

module.exports = { create, findById, updateById, list };
