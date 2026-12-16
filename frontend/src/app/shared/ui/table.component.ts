import { Component } from '@angular/core';

@Component({
  selector: 'app-table',
  standalone: true,
  template: '<div class="table-wrap"><ng-content></ng-content></div>',
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }

    .table-wrap {
      overflow-x: auto;
    }
  `]
})
export class TableComponent {}
