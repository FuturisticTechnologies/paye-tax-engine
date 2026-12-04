import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ToastService } from '../services/toast.service';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let toast: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['error']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: ToastService, useValue: toast },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  function fail(status: number, body: unknown = null): unknown {
    let caught: unknown;
    http.get('/x').subscribe({ error: (e) => (caught = e) });
    controller.expectOne('/x').flush(body, { status, statusText: 'err' });
    return caught;
  }

  it('toasts a friendly message for 403 and rethrows', () => {
    const caught = fail(403);
    expect(toast.error).toHaveBeenCalledWith('You do not have permission to do that.');
    expect(caught).toBeTruthy();
  });

  it('toasts server errors', () => {
    fail(500);
    expect(toast.error).toHaveBeenCalledWith('The server hit a problem. Please try again shortly.');
  });

  it('leaves 404 and 422 for the component to show inline', () => {
    fail(404);
    fail(422, { detail: [{ loc: ['body', 'email'], msg: 'bad' }] });
    expect(toast.error).not.toHaveBeenCalled();
  });
});
