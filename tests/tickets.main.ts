import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
import '../src/app/features/tickets/ticket-api.service.spec';
import '../src/app/features/tickets/ticket-components.spec';
import '../src/app/features/tickets/ticket-interceptors.spec';
import '../src/app/features/tickets/ticket-templates.spec';
