import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AppLayout } from './app-layout';

describe('AppLayout', () => {
  let component: AppLayout;
  let fixture: ComponentFixture<AppLayout>;

  let originalMatchMedia: PropertyDescriptor | undefined;

  beforeEach(async () => {
    originalMatchMedia = Object.getOwnPropertyDescriptor(
      window,
      'matchMedia',
    );

    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn().mockReturnValue(true),
      })),
    });

    await TestBed.configureTestingModule({
      imports: [AppLayout],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AppLayout);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  afterEach(() => {
    fixture?.destroy();

    if (originalMatchMedia) {
      Object.defineProperty(
        window,
        'matchMedia',
        originalMatchMedia,
      );
    } else {
      Reflect.deleteProperty(window, 'matchMedia');
    }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});