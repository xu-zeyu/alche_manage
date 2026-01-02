import request from '@/utils/http/index'
import Qs from 'qs'

/** 获取当前的用户 GET /api/currentUser */
export async function currentUserApi() {
  return request({
    url: '/admin/info',
    method: 'get',
  });
}

/** 登录接口 POST /oauth/token */
export async function login(body: API.LoginParams) {
  return request({
    url: '/oauth/token',
    auth: {
      username: 'user_center_manage',
      password: 'secret_key',
    },
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: Qs.stringify({
      username: body.username,
      password: body.password,
      client_id: 'user_center_manage',
      grant_type: 'password',
      scope: 'write',
      client_secret: 'secret_key',
    }),
  });
}

const BASE_SELF_PATH = '/self'
// 获取用户权限信息
export const getSelfInfo = async () =>
  request({
    url: BASE_SELF_PATH,
    method: 'get'
  })
