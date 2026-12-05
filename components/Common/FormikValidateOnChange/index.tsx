import { useFormikContext } from 'formik';
import { useEffect } from 'react';

/**
 * Replaces Formik's `validateOnChange` (set it to `false`) to validate rendered
 * values, so password manager autofill isn't checked against stale ones. Also
 * validates the initial values, so submit buttons start disabled.
 */
const FormikValidateOnChange = () => {
  const { values, validateForm } = useFormikContext();

  useEffect(() => {
    validateForm(values);
  }, [values, validateForm]);

  return null;
};

export default FormikValidateOnChange;
