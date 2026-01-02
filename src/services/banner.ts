import request from '@/utils/http/index'

export async function bannerListApi(params: any) {
  return request({
    url: '/banner/list',
    method: 'get',
    params
  });
}


export async function bannerByOneApi(id: number) {
  return request({
    url: `/banner/${id}`,
    method: 'get',
  });
}
