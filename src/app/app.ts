import { Component } from '@angular/core';
import { Concierge } from './concierge';

@Component({
  selector: 'app-root',
  imports: [Concierge],
  template: '<app-concierge />',
  styles: ':host { display: block; height: 100%; }',
})
export class App {}
