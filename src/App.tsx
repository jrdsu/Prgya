import React from 'react';
import { ClinicProvider, useClinic } from './store/ClinicContext';
import { BackupRestoreScreen } from './screens/BackupRestoreScreen';
import { ClinicSettingsScreen } from './screens/ClinicSettingsScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { MedicinePrescriptionScreen } from './screens/MedicinePrescriptionScreen';
import { MedicineStockScreen } from './screens/MedicineStockScreen';
import { PatientRecordsScreen } from './screens/PatientRecordsScreen';
import { PatientRegistrationScreen } from './screens/PatientRegistrationScreen';
import { PrescriptionHistoryScreen } from './screens/PrescriptionHistoryScreen';
import { ReportsExportScreen } from './screens/ReportsExportScreen';

const ClinicRouter: React.FC = () => {
  const { activeView } = useClinic();

  switch (activeView) {
    case 'dashboard':
      return <DashboardScreen />;
    case 'patient-registration':
      return <PatientRegistrationScreen />;
    case 'patient-records':
      return <PatientRecordsScreen />;
    case 'medicine-prescription':
      return <MedicinePrescriptionScreen />;
    case 'prescription-history':
      return <PrescriptionHistoryScreen />;
    case 'medicine-stock':
      return <MedicineStockScreen />;
    case 'reports-export':
      return <ReportsExportScreen />;
    case 'backup-restore':
      return <BackupRestoreScreen />;
    case 'clinic-settings':
      return <ClinicSettingsScreen />;
    default:
      return <DashboardScreen />;
  }
};

export default function App() {
  return (
    <ClinicProvider>
      <ClinicRouter />
    </ClinicProvider>
  );
}
