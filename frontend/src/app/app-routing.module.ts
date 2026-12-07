// src/app/app-routing.module.ts
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { PhoneLayoutComponent } from './layouts/phone-layout/phone-layout.component';
import { DesktopLayoutComponent } from './layouts/desktop-layout/desktop-layout.component';

import { DeviceSelectorComponent } from './pages/device-selector/device-selector.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', component: DeviceSelectorComponent },
  // ===== PHONE PAGES INSIDE PHONE LAYOUT =====
  {
    path: '',
    component: PhoneLayoutComponent,
    children: [
      {
        path: 'mobile',
        loadChildren: () =>
          import('./pages/Phone/home/home.module').then((m) => m.HomeModule),
      },
      {
        path: 'login',
        loadChildren: () =>
          import('./pages/Phone/login/login.module').then((m) => m.LoginModule),
      },
      {
        path: 'register',
        loadChildren: () =>
          import('./pages/Phone/register/register.module').then((m) => m.RegisterModule),
      },
      {
        path: 'homepage',
        loadChildren: () =>
          import('./pages/Phone/homepage/homepage.module').then((m) => m.HomepageModule),
      },
      {
        path: 'emergency-contacts',
        loadChildren: () =>
          import('./pages/Phone/emergencyContacts/emergencyContacts.module').then(
            (m) => m.EmergencyContactsModule
          ),
      },
      {
        path: 'add-medication',
        loadChildren: () =>
          import('./pages/Phone/addMedication/addMedication.module').then(
            (m) => m.AddMedicationModule
          ),
      },
      {
        path: 'add-medication3',
        loadChildren: () =>
          import('./pages/Phone/addMedication3/addMedication3.module').then(
            (m) => m.AddMedication3Module
          ),
      },
      {
        path: 'add-medication-days',
        loadChildren: () =>
          import('./pages/Phone/add-medication-days/add-medication-days.module')
            .then(m => m.AddMedicationDaysModule)
      },
      {
        path: 'add-medication-dosage',
        loadChildren: () =>
          import('./pages/Phone/add-medication-dosage/add-medication-dosage.module')
            .then(m => m.AddMedicationDosageModule)
      },
      {
        path: 'add-medication-time',
        loadChildren: () =>
          import('./pages/Phone/add-medication-time/add-medication-time.module')
            .then(m => m.AddMedicationTimeModule)
      },
      {
        path: 'reports',
        loadChildren: () =>
          import('./pages/Phone/reports/reports.module')
            .then(m => m.ReportsModule)
      }

    ],
  },

  // ===== DESKTOP PAGES INSIDE DESKTOP LAYOUT =====

  {
    path: 'persona1',
    component: DesktopLayoutComponent,
    children: [
      {
        path: '',
        loadChildren: () =>
          import('./pages/persona1folder/persona1folder.module').then(
            (m) => m.Persona1FolderModule
          ),
      },
    ],
  },

  // ===== OTHER DESKTOP AREAS (unchanged) =====
  {
    path: 'persona4',
    loadChildren: () =>
      import('./pages/persona4/homepage/persona4.module').then((m) => m.Persona4Module),
  },
  {
    path: 'medlist',
    loadChildren: () =>
      import('./pages/persona4/medlist/medlist.module').then((m) => m.MedlistModule),
  },
  {path: 'emergency',
    loadChildren: () =>
      import('./pages/persona4/emergency/emergency.module').then((m) => m.EmergencyModule),
  },
  {
    path: 'persona3',
    loadChildren: () =>
      import('./pages/persona3/persona3.module').then((m) => m.Persona3Module),
  },

  // ===== FALLBACK =====
  { path: '**', redirectTo: '' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
