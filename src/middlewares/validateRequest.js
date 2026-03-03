function validateBody(requiredFields) {
  return (req, res, next) => {
    const missing = [];
    const empty   = [];

    for (const field of requiredFields) {
      if (!(field in req.body)) {
        missing.push(field);
      } else if (
        req.body[field] === null ||
        req.body[field] === undefined ||
        String(req.body[field]).trim() === ''
      ) {
        empty.push(field);
      }
    }

    if (missing.length > 0 || empty.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation error in request body.',
        errors: {
          ...(missing.length > 0 && { missing_fields: missing }),
          ...(empty.length > 0   && { empty_fields:   empty   }),
        },
      });
    }

    next();
  };
}

function validateParamId(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params[paramName];
    const id    = parseInt(value);

    if (!value || isNaN(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid param ':${paramName}'. Must be a positive integer.`,
        received: value,
      });
    }

    req.params[paramName] = id;
    next();
  };
}


function validateTypes(schema) {
  return (req, res, next) => {
    const errors = [];

    for (const [field, expectedType] of Object.entries(schema)) {
      const value = req.body[field];

      if (value === undefined || value === null) continue;

      let valid = false;

      switch (expectedType) {
        case 'string':
          valid = typeof value === 'string';
          break;
        case 'number':
          valid = !isNaN(parseFloat(value)) && isFinite(value);
          break;
        case 'integer':
          valid = Number.isInteger(Number(value)) && Number(value) >= 0;
          break;
        case 'boolean':
          valid = typeof value === 'boolean' || value === 'true' || value === 'false';
          break;
        case 'email':
          valid = test(value);
          break;
        case 'date':
          valid = !isNaN(Date.parse(value));
          break;
        default:
          valid = true;
      }

      if (!valid) {
        errors.push({
          field,
          expected: expectedType,
          received: typeof value,
          value,
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation error: invalid field types.',
        errors,
      });
    }

    next();
  };
}


function validateBodyNotEmpty(req, res, next) {
  if (
    (req.method === 'POST' || req.method === 'PUT') &&
    (!req.body || Object.keys(req.body).length === 0)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Request body cannot be empty.',
    });
  }
  next();
}

function validateQuery(schema) {
  return (req, res, next) => {
    const errors = [];

    for (const [param, expectedType] of Object.entries(schema)) {
      const value = req.query[param];
      if (!value) continue; 

      let valid = false;

      switch (expectedType) {
        case 'integer':
          valid = Number.isInteger(Number(value)) && Number(value) > 0;
          break;
        case 'string':
          valid = typeof value === 'string' && value.trim() !== '';
          break;
        case 'boolean':
          valid = value === 'true' || value === 'false';
          break;
        default:
          valid = true;
      }

      if (!valid) {
        errors.push({
          param,
          expected: expectedType,
          received: value,
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation error in query parameters.',
        errors,
      });
    }

    next();
  };
}

module.exports = {
  validateBody,
  validateParamId,
  validateTypes,
  validateBodyNotEmpty,
  validateQuery,
};