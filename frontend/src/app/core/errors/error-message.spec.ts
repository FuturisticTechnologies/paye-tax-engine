import { errorMessage } from './error-message';

describe('errorMessage', () => {
  it('uses a string detail from the API', () => {
    expect(errorMessage({ status: 400, error: { detail: 'Duplicate NI number' } })).toBe('Duplicate NI number');
  });

  it('flattens FastAPI validation detail arrays instead of [object Object]', () => {
    const err = {
      status: 422,
      error: {
        detail: [
          { loc: ['body', 'email'], msg: 'value is not a valid email address', type: 'value_error' },
          { loc: ['body', 'weekly_hours'], msg: 'Input should be less than or equal to 168' },
        ],
      },
    };
    expect(errorMessage(err)).toBe(
      'email: value is not a valid email address; weekly_hours: Input should be less than or equal to 168',
    );
  });

  it('maps statuses without a detail to friendly messages', () => {
    expect(errorMessage({ status: 403 })).toContain('permission');
    expect(errorMessage({ status: 404 })).toContain('could not be found');
    expect(errorMessage({ status: 422 })).toContain('not valid');
    expect(errorMessage({ status: 503 })).toContain('server');
    expect(errorMessage({ status: 0 })).toContain('Cannot reach the server');
  });

  it('falls back to the error message and then the provided fallback', () => {
    expect(errorMessage({ status: 400, message: 'Bad thing' })).toBe('Bad thing');
    expect(errorMessage({}, 'Could not load employees')).toBe('Could not load employees');
    expect(errorMessage(null)).toBe('Something went wrong');
  });
});
