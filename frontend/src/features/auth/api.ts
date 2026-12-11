import { api } from '@/lib/api'
import type {
  RequestLogin,
  RequestLoginCode,
  RequestLoginWithCode,
  RequestRegisterUser,
  ResponseRegisteredUser,
  ResponseUserProfile,
} from '@/types/api'

export const authApi = {
  login: (request: RequestLogin) => api.post<ResponseRegisteredUser>('/login', request),
  /** Responde sempre 204 quando o e-mail é válido, exista a conta ou não. */
  requestLoginCode: (request: RequestLoginCode) => api.post<void>('/login/code/request', request),
  loginWithCode: (request: RequestLoginWithCode) => api.post<ResponseRegisteredUser>('/login/code', request),
  register: (request: RequestRegisterUser) => api.post<ResponseRegisteredUser>('/users', request),
  getProfile: () => api.get<ResponseUserProfile>('/users'),
}
