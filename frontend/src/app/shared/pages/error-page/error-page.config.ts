export const ERROR_CODES = [
  400, 401, 403, 404, 405,
  408, 409, 422, 429,
  500, 502, 503, 504,
] as const;

export type ErrorCode = typeof ERROR_CODES[number];

export interface ErrorAction {
  label: string;
  route?: string;
  action?: 'reload';
}

export interface ErrorTheme {
  iconClass: string;
  backgroundClass: string;
  textClass: string;
  buttonClass: string;
}

export interface ErrorPageConfig extends ErrorTheme {
  code: ErrorCode;
  title: string;
  description: string;
  iconPath: string;
  primaryAction: ErrorAction;
  secondaryAction?: ErrorAction;
}

const THEMES = {
  amber: {
    iconClass: 'text-amber-600',
    backgroundClass: 'bg-amber-100',
    textClass: 'text-amber-600',
    buttonClass: 'bg-amber-700 hover:bg-amber-800',
  },

  red: {
    iconClass: 'text-red-600',
    backgroundClass: 'bg-red-100',
    textClass: 'text-red-600',
    buttonClass: 'bg-red-700 hover:bg-red-800',
  },

  blue: {
    iconClass: 'text-blue-600',
    backgroundClass: 'bg-blue-100',
    textClass: 'text-blue-600',
    buttonClass: 'bg-blue-700 hover:bg-blue-800',
  },

  orange: {
    iconClass: 'text-orange-600',
    backgroundClass: 'bg-orange-100',
    textClass: 'text-orange-600',
    buttonClass: 'bg-orange-700 hover:bg-orange-800',
  },

  purple: {
    iconClass: 'text-purple-600',
    backgroundClass: 'bg-purple-100',
    textClass: 'text-purple-600',
    buttonClass: 'bg-purple-700 hover:bg-purple-800',
  },

  teal: {
    iconClass: 'text-teal-600',
    backgroundClass: 'bg-teal-100',
    textClass: 'text-teal-600',
    buttonClass: 'bg-teal-700 hover:bg-teal-800',
  },

  pink: {
    iconClass: 'text-pink-600',
    backgroundClass: 'bg-pink-100',
    textClass: 'text-pink-600',
    buttonClass: 'bg-pink-700 hover:bg-pink-800',
  },

  indigo: {
    iconClass: 'text-indigo-600',
    backgroundClass: 'bg-indigo-100',
    textClass: 'text-indigo-600',
    buttonClass: 'bg-indigo-700 hover:bg-indigo-800',
  },

  slate: {
    iconClass: 'text-slate-600',
    backgroundClass: 'bg-slate-100',
    textClass: 'text-slate-600',
    buttonClass: 'bg-slate-700 hover:bg-slate-800',
  },

  cyan: {
    iconClass: 'text-cyan-600',
    backgroundClass: 'bg-cyan-100',
    textClass: 'text-cyan-600',
    buttonClass: 'bg-cyan-700 hover:bg-cyan-800',
  },
} satisfies Record<string, ErrorTheme>;

type ThemeName = keyof typeof THEMES;


const ACTIONS = {
  home: {
    label: 'Go home',
    route: '/',
  },

  login: {
    label: 'Sign in',
    route: '/login',
  },

  dashboard: {
    label: 'Go to dashboard',
    route: '/dashboard',
  },
} satisfies Record<string, ErrorAction>;

function createErrorPage(
  code: ErrorCode,
  title: string,
  description: string,
  iconPath: string,
  theme: ThemeName,
  primaryAction: ErrorAction = ACTIONS.home,
  secondaryAction?: ErrorAction,
): ErrorPageConfig {
  return {
    code,
    title,
    description,
    iconPath,
    ...THEMES[theme],
    primaryAction,
    secondaryAction,
  };
}

export const ERROR_PAGES: Record<ErrorCode, ErrorPageConfig> = {

  400: createErrorPage(
    400,
    'Bad Request',
    'The request could not be processed. Please check your information.',
    'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z M14 2v6h6 M12 11v4 M12 18h.01',
    'amber',
  ),

  401: createErrorPage(
    401,
    'Unauthorized',
    'You need to sign in to access this page.',
    'M7 11V7a5 5 0 0 1 10 0v4 M12 15v2 M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z',
    'amber',
    ACTIONS.login,
    ACTIONS.home,
  ),

  403: createErrorPage(
    403,
    'Access Forbidden',
    'You do not have permission to access this resource.',
    'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z M9 9l6 6 M15 9l-6 6',
    'red',
    ACTIONS.dashboard,
    ACTIONS.home,
  ),

  404: createErrorPage(
    404,
    'Page Not Found',
    'The page you are looking for does not exist or has been moved.',
    'M21 21l-6-6 M7 7l6 6 M13 7l-6 6 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
    'blue',
  ),

  405: createErrorPage(
    405,
    'Method Not Allowed',
    'This operation is not supported for the requested resource.',
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M5 5l14 14',
    'orange',
  ),

  408: createErrorPage(
    408,
    'Request Timeout',
    'The request took too long to complete. Please try again.',
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M12 6v6l4 2',
    'amber',
  ),

  409: createErrorPage(
    409,
    'Conflict',
    'The request conflicts with the current state of the resource.',
    'M7 3v12a4 4 0 0 0 4 4h8 M15 15l4 4-4 4 M17 3v8a4 4 0 0 1-4 4H5 M9 11l-4 4 4 4',
    'teal',
    ACTIONS.dashboard,
    ACTIONS.home,
  ),

  422: createErrorPage(
    422,
    'Validation Error',
    'The submitted information could not be validated.',
    'M9 3H5v19h14V3h-4 M9 2h6v4H9Z M9 11l6 6 M15 11l-6 6',
    'pink',
  ),

  429: createErrorPage(
    429,
    'Too Many Requests',
    'You have made too many requests. Please wait before trying again.',
    'M3 19a10 10 0 1 1 18 0Z M12 15l5-7 M5 15h1 M12 5v1 M18 15h1',
    'orange',
  ),

  500: createErrorPage(
    500,
    'Internal Server Error',
    'Something went wrong on our server. Please try again later.',
    'M4 3h16v8H4Z M4 15h16v6H4Z M7 7h.01 M7 18h.01 M12 5v2 M12 9h.01',
    'purple',
  ),

  502: createErrorPage(
    502,
    'Bad Gateway',
    'The server received an invalid response from another server.',
    'M3 3h7v6H3Z M14 15h7v6h-7Z M6 9v5 M18 15v-5 M9 12l6 6 M15 12l-6 6',
    'indigo',
  ),

  503: createErrorPage(
    503,
    'Service Unavailable',
    'The service is temporarily unavailable or undergoing maintenance.',
    'M14 6a5 5 0 0 0-6-5l3 3-4 4-3-3a5 5 0 0 0 6 6L3 19a2 2 0 0 0 3 3l9-9a5 5 0 0 0 6-6l-3 3-4-4Z',
    'slate',
  ),

  504: createErrorPage(
    504,
    'Gateway Timeout',
    'An upstream server took too long to respond.',
    'M10 2h4 M12 2v3 M22 14a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M12 9v5l3 2 M3 3l18 18',
    'cyan',
  ),

};

export function isErrorCode(
  value: unknown,
): value is ErrorCode {
  return (
    typeof value === 'number' &&
    ERROR_CODES.some(code => code === value)
  );
}