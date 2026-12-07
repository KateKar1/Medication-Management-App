// src/app/app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { PhoneLayoutComponent } from './layouts/phone-layout/phone-layout.component';
import { DesktopLayoutComponent } from './layouts/desktop-layout/desktop-layout.component';


@NgModule({
  declarations: [
    AppComponent,
    PhoneLayoutComponent,
    DesktopLayoutComponent,
   
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
