/**
 * 外部商品导入弹窗组件
 */
import React, { useState } from 'react';
import { Modal, Input, Alert, Table, Button, Space, Steps, Select, App } from 'antd';
import { DeleteOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { transformToProductFormVO } from '@/services/product';
import type { ProductFormVO } from '@/services/product/types';
import { createProduct } from '@/services/product';
import '@wangeditor/editor/dist/css/style.css';
import './index.less';

const { TextArea } = Input;

interface ProductImportModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

interface ExternalProduct {
  id?: number;
  productCode?: string;
  productName?: string;
  category?: string;
  categoryId?: number;
  categoryName?: string;
  styleId?: number;
  styleName?: string;
  images?: string;
  detailImages?: string;
  description?: string;
  status?: string;
  sortOrder?: number;
  laborCost?: number;
  skuList?: any[];
  minPrice?: number;
  maxPrice?: number;
  totalStock?: number;
}

interface ImportedProduct extends ProductFormVO {
  _originalData?: any;
  createdTime?: string;
  updatedTime?: string;
}

const ProductImportModal: React.FC<ProductImportModalProps> = ({
  visible,
  onCancel,
  onSuccess,
}) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [jsonInput, setJsonInput] = useState('');
  const [parseError, setParseError] = useState('');
  const [importedProducts, setImportedProducts] = useState<ImportedProduct[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [importing, setImporting] = useState(false);

  // 生成 SKU 编码的函数
  const generateSkuCodes = (productCode: string, skuList: any[]): any[] => {
    if (!skuList || !Array.isArray(skuList)) return [];
    const validProductCode = productCode || 'P';
    return skuList.map((sku: any, index: number) => {
      const skuIndex = (index + 1).toString().padStart(2, '0');
      return {
        ...sku,
        skuCode: `${validProductCode}-${skuIndex}`,
      };
    });
  };

  // 解析 JSON 输入
  const handleParseJson = () => {
    setParseError('');
    try {
      const data = JSON.parse(jsonInput);
      let productsToImport: any[] = [];

      // 处理单个商品对象
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        if (data.id || data.productName) {
          productsToImport = [data];
        }
      }
      // 处理商品数组
      else if (Array.isArray(data)) {
        productsToImport = data.filter(
          (item) => item && (item.id || item.productName)
        );
      }

      if (productsToImport.length === 0) {
        setParseError(intl.formatMessage({ id: 'product.import.noValidData' }));
        return;
      }

      // 转换为表单格式
      const convertedProducts: ImportedProduct[] = productsToImport.map((item) => {
        const productFormVO = transformToProductFormVO(item);
        return {
          ...productFormVO,
          _originalData: item,
        };
      });

      setImportedProducts(convertedProducts);
      setCurrentStep(1);
      message.success(
        intl.formatMessage(
          { id: 'product.import.parseSuccess' },
          { count: convertedProducts.length }
        )
      );
    } catch (error) {
      setParseError(intl.formatMessage({ id: 'product.import.parseError' }));
    }
  };

  // 编辑导入的商品
  const handleEditProduct = (index: number, field: string, value: any) => {
    const newProducts = [...importedProducts];
    const product = { ...newProducts[index], [field]: value };

    // 如果修改的是商品编号，自动更新所有 SKU 编码
    if (field === 'productCode') {
      if (product.skuList && Array.isArray(product.skuList)) {
        product.skuList = generateSkuCodes(value, product.skuList);
      }
    }

    newProducts[index] = product;
    setImportedProducts(newProducts);
  };

  // 删除商品
  const handleDeleteProduct = (index: number) => {
    const newProducts = importedProducts.filter((_, i) => i !== index);
    setImportedProducts(newProducts);
  };

  // 批量导入
  const handleBatchImport = async () => {
    if (importedProducts.length === 0) {
      message.warning(intl.formatMessage({ id: 'product.import.noData' }));
      return;
    }

    setImporting(true);
    let successCount = 0;
    let failCount = 0;

    try {
      // 分批提交，每批5个
      const batchSize = 5;
      for (let i = 0; i < importedProducts.length; i += batchSize) {
        const batch = importedProducts.slice(i, i + batchSize);
        const promises = batch.map(async (product) => {
          try {
            // 移除 id 和其他可能导致冲突的字段，让后端自动生成
            const { id, _originalData, createdTime, updatedTime, skuCount, ...productData } = product;

            // 同时也移除 sku 中的 id
            const cleanedSkuList = productData.skuList?.map((sku: any) => {
              const { id: skuId, createdTime: skuCreatedTime, updatedTime: skuUpdatedTime, ...skuData } = sku;
              return skuData;
            }) || [];

            const response = await createProduct({
              ...productData,
              skuList: cleanedSkuList,
            });
            if (response.code === '200') {
              successCount++;
            } else {
              failCount++;
            }
          } catch (error) {
            failCount++;
          }
        });

        await Promise.all(promises);

        // 更新进度提示
        const processed = Math.min(i + batchSize, importedProducts.length);
        message.info(
          intl.formatMessage(
            { id: 'product.import.progress' },
            { current: processed, total: importedProducts.length }
          )
        );
      }

      message.success(
        intl.formatMessage(
          { id: 'product.import.complete' },
          { success: successCount, fail: failCount }
        )
      );

      onSuccess();
      handleCancel();
    } catch (error) {
      message.error(intl.formatMessage({ id: 'product.import.failed' }));
    } finally {
      setImporting(false);
    }
  };

  // 取消并重置
  const handleCancel = () => {
    setJsonInput('');
    setParseError('');
    setImportedProducts([]);
    setCurrentStep(0);
    setImporting(false);
    onCancel();
  };

  // 表格列配置
  const columns = [
    {
      title: intl.formatMessage({ id: 'product.table.name' }),
      dataIndex: 'name',
      key: 'name',
      width: 150,
      render: (_: any, record: ImportedProduct, index: number) => (
        <Input
          value={record.name}
          onChange={(e) => handleEditProduct(index, 'name', e.target.value)}
          size="small"
        />
      ),
    },
    {
      title: intl.formatMessage({ id: 'product.table.productCode' }),
      dataIndex: 'productCode',
      key: 'productCode',
      width: 120,
      render: (_: any, record: ImportedProduct, index: number) => (
        <Input
          value={record.productCode}
          onChange={(e) => handleEditProduct(index, 'productCode', e.target.value)}
          size="small"
        />
      ),
    },
    {
      title: intl.formatMessage({ id: 'product.table.categoryId' }),
      dataIndex: 'categoryId',
      key: 'categoryId',
      width: 80,
      render: (_: any, record: ImportedProduct, index: number) => (
        <Input
          type="number"
          value={record.categoryId}
          onChange={(e) => handleEditProduct(index, 'categoryId', parseInt(e.target.value) || 0)}
          size="small"
        />
      ),
    },
    {
      title: intl.formatMessage({ id: 'product.table.status' }),
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (_: any, record: ImportedProduct, index: number) => (
        <Select
          value={record.status}
          onChange={(value) => handleEditProduct(index, 'status', value)}
          size="small"
          style={{ width: '100%' }}
        >
          <Select.Option value={0}>{intl.formatMessage({ id: 'product.status.off' })}</Select.Option>
          <Select.Option value={1}>{intl.formatMessage({ id: 'product.status.on' })}</Select.Option>
        </Select>
      ),
    },
    {
      title: '原始ID',
      dataIndex: '_originalId',
      key: '_originalId',
      width: 80,
      render: (_: any, record: ImportedProduct) => (
        <span style={{ color: '#8c8c8c', fontSize: '12px' }}>
          {record._originalData?.id || '-'}
        </span>
      ),
    },
    {
      title: intl.formatMessage({ id: 'product.table.operation' }),
      key: 'operation',
      width: 80,
      render: (_: any, _record: ImportedProduct, index: number) => (
        <Button
          type="text"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleDeleteProduct(index)}
        />
      ),
    },
  ];

  return (
    <Modal
      title={intl.formatMessage({ id: 'product.import.title' })}
      open={visible}
      onCancel={handleCancel}
      width={900}
      footer={
        <Space>
          <Button onClick={handleCancel}>
            {intl.formatMessage({ id: 'common.cancel' })}
          </Button>
          {currentStep === 0 && (
            <Button type="primary" onClick={handleParseJson}>
              {intl.formatMessage({ id: 'product.import.next' })}
            </Button>
          )}
          {currentStep === 1 && (
            <>
              <Button onClick={() => setCurrentStep(0)}>
                {intl.formatMessage({ id: 'product.import.back' })}
              </Button>
              <Button
                type="primary"
                onClick={handleBatchImport}
                loading={importing}
              >
                {intl.formatMessage({ id: 'product.import.submit' })}
              </Button>
            </>
          )}
        </Space>
      }
    >
      <Steps current={currentStep} style={{ marginBottom: 24 }}>
        <Steps.Step
          title={intl.formatMessage({ id: 'product.import.step1' })}
          description={intl.formatMessage({ id: 'product.import.step1Desc' })}
        />
        <Steps.Step
          title={intl.formatMessage({ id: 'product.import.step2' })}
          description={intl.formatMessage({ id: 'product.import.step2Desc' })}
        />
      </Steps>

      {currentStep === 0 && (
        <div>
          <Alert
            message={intl.formatMessage({ id: 'product.import.tip' })}
            description={
              <div>
                <div>{intl.formatMessage({ id: 'product.import.tipDesc' })}</div>
                <div style={{ marginTop: 8, fontWeight: 500 }}>
                  {intl.formatMessage({ id: 'product.import.idWarning' })}
                </div>
              </div>
            }
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          <TextArea
            rows={12}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={intl.formatMessage({ id: 'product.import.placeholder' })}
            style={{ fontFamily: 'monospace' }}
          />
          {parseError && (
            <Alert
              message={parseError}
              type="error"
              showIcon
              style={{ marginTop: 16 }}
            />
          )}
        </div>
      )}

      {currentStep === 1 && (
        <div>
          <Alert
            message={intl.formatMessage(
              { id: 'product.import.ready' },
              { count: importedProducts.length }
            )}
            description={intl.formatMessage({ id: 'product.import.idRemovedTip' })}
            type="success"
            showIcon
            icon={<CheckCircleOutlined />}
            style={{ marginBottom: 16 }}
          />
          <Table
            columns={columns}
            dataSource={importedProducts}
            rowKey={(record) => record.id || Math.random().toString(36).substring(7)}
            pagination={false}
            scroll={{ y: 400 }}
            size="small"
          />
        </div>
      )}
    </Modal>
  );
};

export default ProductImportModal;
