import { fakeAsync, tick } from '@angular/core/testing';

import { ToastService } from './toast.service';

describe('ToastService', () => {
  it('adds a toast and auto dismisses it', fakeAsync(() => {
    const service = new ToastService();
    service.error('Boom');
    expect(service.toasts().map((t) => t.message)).toEqual(['Boom']);

    tick(6000);
    expect(service.toasts()).toEqual([]);
  }));

  it('ignores a duplicate message already on screen', fakeAsync(() => {
    const service = new ToastService();
    service.error('Boom');
    service.error('Boom');
    expect(service.toasts().length).toBe(1);
    tick(6000);
  }));

  it('dismisses a toast by id and caps the visible list', fakeAsync(() => {
    const service = new ToastService();
    for (let i = 0; i < 6; i++) {
      service.error(`m${i}`);
    }
    expect(service.toasts().length).toBe(4);

    service.dismiss(service.toasts()[0].id);
    expect(service.toasts().length).toBe(3);
    tick(6000);
  }));
});
