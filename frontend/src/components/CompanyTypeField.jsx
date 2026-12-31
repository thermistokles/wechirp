import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

import { COMPANY_TYPES } from '../utils/companyTypes';

// A select with the types of company. Takes the props of TextField.
export default function CompanyTypeField(props) {
  return (
    <TextField select label="What is your company about?" {...props}>
      {COMPANY_TYPES.map(({ value, label }) => (
        <MenuItem key={value} value={value}>
          {label}
        </MenuItem>
      ))}
    </TextField>
  );
}
