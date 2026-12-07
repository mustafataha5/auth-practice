import { TestBed } from '@angular/core/testing';
import { AuthLifecycleService } from './auth-lifecycle.service';

describe('AuthLifecycleService', () => {
  let service: AuthLifecycleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthLifecycleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
