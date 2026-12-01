import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { Row } from './row';

@Component({
  imports: [Row],
  template: '<ng-template [sioRow]="items" let-item>{{ item }}</ng-template>',
})
class Host {
  items = ['a', 'b'];
}

describe('Row', () => {
  it('should attach to an ng-template', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
