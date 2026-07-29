import { ScrollView, StyleSheet } from 'react-native';
import { List } from 'react-native-paper';

import { REPORT_TYPES } from '../../constants/report';
import { REPORT_ROUTES } from '../../navigation/routeNames';

export default function ReportListScreen({ navigation }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      {REPORT_TYPES.map((report) => (
        <List.Item
          key={report.key}
          title={report.label}
          left={(props) => <List.Icon {...props} icon={report.icon} />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate(REPORT_ROUTES.DETAIL, { reportType: report.key })}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
});
