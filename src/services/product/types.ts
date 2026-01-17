/**
 * 商品相关类型定义
 */

export interface ProductVO {
  id: number;
  productCode?: string;
  name: string;
  subTitle?: string;
  description?: string;
  mainImage?: string;
  images?: string;
  categoryId?: number;
  status?: number;
  sort?: number;
  detail?: string;
  skuList?: SkuVO[];
  skuCount?: number;
  createdTime?: string;
  updatedTime?: string;
}

export interface ProductFormVO {
  id?: number;
  productCode?: string;
  name: string;
  subTitle?: string;
  description?: string;
  mainImage?: string;
  images?: string | string[];
  categoryId: number;
  status?: number;
  sort?: number;
  detail?: string;
  skuList?: SkuFormVO[];
  skuCount?: number;
}

export interface SkuVO {
  id: number;
  productId: number;
  skuCode?: string;
  name?: string;
  weight?: number;
  specsJson?: string;
  stock?: number;
  sort?: number;
  createdTime?: string;
  updatedTime?: string;
}

export interface SkuFormVO {
  id?: number;
  productId?: number;
  skuCode?: string;
  name?: string;
  weight?: number;
  specsJson?: string;
  stock?: number;
  sort?: number;
}

export interface ProductPageParams {
  page: number;
  size: number;
  name?: string;
  productCode?: string;
  categoryId?: number;
  status?: number;
}

export interface PageResult<T> {
  records: T[];
  total: number;
  size: number;
  current: number;
  pages: number;
}

export interface ApiResponse<T = any> {
  code: string;
  message?: string;
  data: T;
}

/**
 * 将外部商品数据转换为 ProductFormVO 格式
 */
export function transformToProductFormVO(data: any): ProductFormVO {
  const formVO: ProductFormVO = {
    id: data.id,
    productCode: data.productCode || '',
    name: data.productName || data.name || '',
    subTitle: data.productName || data.subTitle || '',
    description: data.description || '',
    mainImage: '',
    images: '',
    categoryId: data.categoryId || 0,
    status: data.status === 'enabled' || data.status === 1 ? 1 : 0,
    sort: data.sortOrder || data.sort || 0,
    detail: '',
    skuList: [],
    skuCount: data.totalStock || 0,
  };

  // 处理主图和商品图片
  if (data.images && typeof data.images === 'string') {
    try {
      const imagesArray = JSON.parse(data.images);
      if (Array.isArray(imagesArray) && imagesArray.length > 0) {
        // 第一张图作为主图
        formVO.mainImage = imagesArray[0];
        // 其余作为商品图片
        if (imagesArray.length > 1) {
          formVO.images = JSON.stringify(imagesArray.slice(1));
        } else {
          formVO.images = JSON.stringify([]);
        }
      }
    } catch (error) {
      formVO.images = JSON.stringify([]);
    }
  }

  // 处理详情图片（作为富文本详情）
  if (data.detailImages && typeof data.detailImages === 'string') {
    try {
      const detailImagesArray = JSON.parse(data.detailImages);
      if (Array.isArray(detailImagesArray) && detailImagesArray.length > 0) {
        const htmlContent = detailImagesArray
          .map((url: string) => `<img src="${url}" style="max-width:100%;"/>`)
          .join('\n');
        formVO.detail = htmlContent;
      }
    } catch (error) {
      formVO.detail = '';
    }
  }

  // 处理 SKU 列表
  if (data.skuList && Array.isArray(data.skuList)) {
    const productCode = data.productCode || 'P';
    formVO.skuList = data.skuList.map((sku: any, index: number) => {
      // 始终根据商品编号自动生成 SKU 编码
      const skuIndex = (index + 1).toString().padStart(2, '0');
      const skuCode = `${productCode}-${skuIndex}`;

      return {
        id: sku.id,
        productId: sku.productId || data.id,
        skuCode,
        name: sku.specName || '',
        weight: sku.weight || 0,
        specsJson: JSON.stringify({
          unit: sku.unit || '克',
          purity: sku.purity || '999',
          laborCost: sku.laborCost || 0,
        }),
        stock: sku.stockQuantity || sku.stock || 0,
        sort: sku.sortOrder || sku.sort || 0,
      };
    });
  }

  return formVO;
}
