const Settings = require('../models/settings.model');

const findByCompany = (companyId) => Settings.findOne({ company: companyId });

const upsert = (companyId, update) =>
  Settings.findOneAndUpdate({ company: companyId }, update, {
    new: true,
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true,
  });

module.exports = { findByCompany, upsert };
