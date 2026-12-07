import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Persona1FolderComponent } from './persona1folder.component';

const routes: Routes = [
  {
    path: '',
    component: Persona1FolderComponent,
    children: [
      {
        path: '',
        loadChildren: () =>
          import('./persona1/persona1.module').then((m) => m.Persona1Module),
      },
      {
        path: 'report',
        loadChildren: () =>
          import('./persona1report/persona1report.module').then((m) => m.Persona1reportModule),
      },
      {
        path: 'contacts',
        loadChildren: () =>
          import('./persona1contacts/persona1contacts.module').then((m) => m.Persona1contactsModule),
      },
      {
        path: 'doctors',
        loadChildren: () =>
          import('./persona1doctors/persona1doctors.module').then((m) => m.Persona1doctorsModule),
      },
      {
        path: 'pharmacy',
        loadChildren: () =>
          import('./persona1pharmacy/persona1pharmacy.module').then((m) => m.Persona1pharmacyModule),
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class Persona1FolderRoutingModule {}
