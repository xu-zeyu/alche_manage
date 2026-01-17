/**
 * 商品管理 API 服务
 */
import request from '@/utils/http/index';
import type {
  ProductVO,
  ProductFormVO,
  SkuVO,
  SkuFormVO,
  ProductPageParams,
  PageResult,
  ApiResponse,
} from './types';
import { transformToProductFormVO } from './types';

/**
 * 分页查询商品列表
 */
export async function getProductPage(params: ProductPageParams): Promise<ApiResponse<PageResult<ProductVO>>> {
  return request({
    url: '/product/page',
    method: 'GET',
    params,
  });
}

/**
 * 根据ID查询商品详情
 */
export async function getProductById(id: number): Promise<ApiResponse<ProductVO>> {
  return request({
    url: `/product/${id}`,
    method: 'GET',
  });
}

/**
 * 创建商品
 */
export async function createProduct(data: ProductFormVO): Promise<ApiResponse<any>> {
  return request({
    url: '/product/create',
    method: 'POST',
    data,
  });
}

/**
 * 更新商品
 */
export async function updateProduct(data: ProductFormVO): Promise<ApiResponse<any>> {
  return request({
    url: '/product/update',
    method: 'PUT',
    data,
  });
}

/**
 * 删除商品
 */
export async function deleteProduct(id: number): Promise<ApiResponse<any>> {
  return request({
    url: `/product/${id}`,
    method: 'DELETE',
  });
}

/**
 * 获取商品SKU列表
 */
export async function getProductSkuList(productId: number): Promise<ApiResponse<SkuVO[]>> {
  return request({
    url: `/product/${productId}/sku/list`,
    method: 'GET',
  });
}

/**
 * 创建SKU
 */
export async function createSku(productId: number, data: SkuFormVO): Promise<ApiResponse<any>> {
  return request({
    url: `/product/${productId}/sku/create`,
    method: 'POST',
    data,
  });
}

/**
 * 批量创建SKU
 */
export async function batchCreateSku(productId: number, data: SkuFormVO[]): Promise<ApiResponse<any>> {
  return request({
    url: `/product/${productId}/sku/batch-create`,
    method: 'POST',
    data,
  });
}

/**
 * 更新SKU
 */
export async function updateSku(data: SkuFormVO): Promise<ApiResponse<any>> {
  return request({
    url: '/product/sku/update',
    method: 'PUT',
    data,
  });
}

/**
 * 删除SKU
 */
export async function deleteSku(skuId: number): Promise<ApiResponse<any>> {
  return request({
    url: `/product/sku/${skuId}`,
    method: 'DELETE',
  });
}

/**
 * 导出数据转换函数
 */
export { transformToProductFormVO };