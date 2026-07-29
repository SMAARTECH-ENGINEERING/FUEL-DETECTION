import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, HelperText, TextInput } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';

// RHF-friendly wrapper (pass `value`/`onChange` straight from a Controller
// field) around the native date picker — reused wherever a date field shows
// up (vehicle purchase/insurance/registration dates, driver license expiry,
// maintenance schedules...).
export default function DatePickerField({ label, value, onChange, error, errorMessage, minimumDate, maximumDate }) {
  const [show, setShow] = useState(false);

  const handleChange = (event, selectedDate) => {
    if (Platform.OS === 'android') setShow(false);
    if (event.type === 'dismissed') return;
    if (selectedDate) onChange(selectedDate);
  };

  return (
    <View style={styles.container}>
      <TextInput
        label={label}
        value={value ? new Date(value).toLocaleDateString() : ''}
        editable={false}
        error={!!error}
        right={<TextInput.Icon icon="calendar" onPress={() => setShow(true)} />}
        onPressIn={() => setShow(true)}
      />
      {value ? (
        <Button compact mode="text" onPress={() => onChange(null)} style={styles.clearButton}>
          Clear date
        </Button>
      ) : null}
      <HelperText type="error" visible={!!error}>
        {errorMessage}
      </HelperText>
      {show ? (
        <DateTimePicker
          value={value ? new Date(value) : new Date()}
          mode="date"
          display="default"
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 0,
  },
  clearButton: {
    alignSelf: 'flex-start',
  },
});
