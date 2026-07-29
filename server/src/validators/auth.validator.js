const Joi = require('joi');

const passwordRule = Joi.string()
  .min(8)
  .max(128)
  .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
  .messages({
    'string.pattern.base': 'Password must contain at least one letter and one number',
  });

const register = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email: Joi.string().trim().email().required(),
    password: passwordRule.required(),
    phone: Joi.string().trim().max(20).optional().allow(null, ''),
  }),
};

const login = {
  body: Joi.object({
    email: Joi.string().trim().email().required(),
    password: Joi.string().required(),
  }),
};

const changePassword = {
  body: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: passwordRule.required().invalid(Joi.ref('currentPassword')).messages({
      'any.invalid': 'New password must be different from the current password',
    }),
  }),
};

const forgotPassword = {
  body: Joi.object({
    email: Joi.string().trim().email().required(),
  }),
};

const resetPassword = {
  params: Joi.object({
    token: Joi.string().trim().required(),
  }),
  body: Joi.object({
    password: passwordRule.required(),
  }),
};

module.exports = { register, login, changePassword, forgotPassword, resetPassword };
