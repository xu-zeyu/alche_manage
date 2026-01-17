import type {ActionType, ProColumns} from '@ant-design/pro-components';
import {PageContainer, ProTable} from '@ant-design/pro-components';
import {Button, Modal, Tag, Image, Space, App} from 'antd';
import {PlusOutlined, ImportOutlined} from '@ant-design/icons';
import React, {useRef, useState} from 'react';
import {useIntl} from '@umijs/max';
import {getProductPage, getProductById, createProduct, updateProduct, deleteProduct} from '@/services/product';
import type {ProductVO, ProductFormVO, ProductPageParams} from '@/services/product/types';
import ProductForm, {ProductFormRef} from './components/ProductForm';
import ProductImportModal from './components/ProductImportModal';
import AccessBtnAuth from '@/components/AccessBtnAuth';
import {AdminAccess} from '@/common/data';

const ProductList: React.FC = () => {
  const intl = useIntl();
  const {modal} = App.useApp();
  const actionRef = useRef<ActionType>(null);
  const formRef = useRef<ProductFormRef>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ProductVO | null>(null);
  const [loading, setLoading] = useState(false);
  const [importModalVisible, setImportModalVisible] = useState(false);

  /**
   * 表格列配置
   */
  const columns: ProColumns<ProductVO>[] = [
    {
      title: intl.formatMessage({id: 'product.table.productInfo'}),
      key: 'productInfo',
      search: false,
      width: 300,
      className: 'product-info-column',
      render: (_, record) => {
        // 解析图片列表
        let allImages: string[] = [];
        if (record.images) {
          try {
            const imagesArray = JSON.parse(record.images);
            if (Array.isArray(imagesArray)) {
              allImages = [...imagesArray].filter(Boolean);
            }
          } catch (error) {
            // 解析失败，忽略 images 字段
          }
        }

        const imageCount = allImages.length;

        return (
          <div style={{display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px 0'}}>
            <div style={{position: 'relative', flexShrink: 0}}>
              <Image.PreviewGroup
                items={allImages}>
                <Image
                  width={64}
                  height={64}
                  src={record.mainImage}
                  style={{borderRadius: 8, objectFit: 'cover', border: '1px solid #f0f0f0'}}
                />
              </Image.PreviewGroup>
              {imageCount > 1 && (
                <div style={{
                  position: 'absolute',
                  bottom: -4,
                  right: -4,
                  background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
                  color: '#fff',
                  fontSize: '11px',
                  padding: '3px 8px',
                  borderRadius: '12px',
                  minWidth: '20px',
                  textAlign: 'center',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                  fontWeight: 600,
                }}>
                  {imageCount}
                </div>
              )}
            </div>
            <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4}}>
              <div style={{fontWeight: 600, fontSize: '14px', color: '#1f1f1f', lineHeight: '1.4'}}>
                {record.name}
              </div>
              {record.subTitle && (
                <div style={{fontSize: '12px', color: '#595959', lineHeight: '1.4', fontWeight: 500}}>
                  {record.subTitle}
                </div>
              )}
              <div style={{fontSize: '12px', color: '#8c8c8c', fontWeight: 500}}>
                {record.productCode || '-'}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: intl.formatMessage({id: 'product.table.categoryId'}),
      dataIndex: 'categoryId',
      key: 'categoryId',
      width: 100,
      search: true,
    },
    {
      title: intl.formatMessage({id: 'product.table.status'}),
      dataIndex: 'status',
      key: 'status',
      width: 90,
      valueType: 'select',
      search: true,
      valueEnum: {
        0: {
          text: intl.formatMessage({id: 'product.status.off'}),
          status: 'Default',
        },
        1: {
          text: intl.formatMessage({id: 'product.status.on'}),
          status: 'Success',
        },
      },
    },
    {
      title: intl.formatMessage({id: 'product.table.info'}),
      key: 'info',
      search: false,
      width: 120,
      render: (_, record) => (
        <div style={{fontSize: '12px', color: '#595959'}}>
          <div style={{marginBottom: 4}}>
            <span style={{color: '#bfbfbf'}}>SKU:</span> {record.skuCount ?? 0}
          </div>
          <div>
            <span style={{color: '#bfbfbf'}}>排序:</span> {record.sort ?? 0}
          </div>
        </div>
      ),
    },
    {
      title: intl.formatMessage({id: 'product.table.createdTime'}),
      dataIndex: 'createdTime',
      key: 'createdTime',
      search: false,
      width: 160,
      valueType: 'dateTime',
      sorter: true,
    },
    {
      title: intl.formatMessage({id: 'product.table.operation'}),
      dataIndex: 'operation',
      key: 'operation',
      search: false,
      width: 140,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size={12}>
          <AccessBtnAuth authority={AdminAccess.PRODUCT_LIST_UPDATE}>
            <Button
              color="primary"
              variant="outlined"
              onClick={() => handleEdit(record)}
            >
              {intl.formatMessage({id: 'common.edit'})}
            </Button>
          </AccessBtnAuth>
          <AccessBtnAuth authority={AdminAccess.PRODUCT_LIST_DELETE}>
            <Button
              danger
              onClick={() => handleDelete(record)}
            >
              {intl.formatMessage({id: 'common.delete'})}
            </Button>
          </AccessBtnAuth>
        </Space>
      ),
    },
  ];

  /**
   * 获取商品列表数据
   */
  const fetchProductList = async (params: any) => {
    const requestParams: ProductPageParams = {
      page: params.current,
      size: params.pageSize,
      name: params.name,
      productCode: params.productCode,
      categoryId: params.categoryId,
      status: params.status,
    };

    try {
      const response: any = await getProductPage(requestParams);
      return {
        data: response.data?.records || [],
        success: response.code === '200',
        total: response.data?.total || 0,
      };
    } catch (error) {
      return {
        data: [],
        success: false,
        total: 0,
      };
    }
  };

  /**
   * 打开新增/编辑模态框
   */
  const handleCreate = () => {
    console.log('Before setModalVisible - current value:', modalVisible);
    setEditingRecord(null);
    setModalVisible(true);
    console.log('After setModalVisible - new value should be:', true);
  };

  /**
   * 编辑商品
   */
  const handleEdit = async (record: ProductVO) => {
    try {
      const response: any = await getProductById(record.id);
      if (response.code === '200') {
        setEditingRecord(response.data);
        setModalVisible(true);
      }
    } catch (error) {
      modal.error({
        title: intl.formatMessage({id: 'product.message.fetchDetailFailed'}),
      });
    }
  };

  /**
   * 删除商品
   */
  const handleDelete = (record: ProductVO) => {
    modal.confirm({
      title: intl.formatMessage({id: 'product.modal.deleteConfirm'}),
      content: intl.formatMessage({id: 'product.modal.deleteConfirmContent'}, {name: record.name}),
      okText: intl.formatMessage({id: 'common.yes'}),
      cancelText: intl.formatMessage({id: 'common.no'}),
      onOk: async () => {
        try {
          const response = await deleteProduct(record.id);
          if (response.code === '200') {
            modal.success({
              content: intl.formatMessage({id: 'product.message.deleteSuccess'}),
            });
            actionRef.current?.reload();
          }
        } catch (error) {
          modal.error({
            title: intl.formatMessage({id: 'product.message.deleteFailed'}),
          });
        }
      },
    });
  };

  /**
   * 提交表单
   */
  const handleSubmit = async () => {
    if (!formRef.current) return;

    try {
      setLoading(true);
      const formData = await formRef.current.getValues();

      // 编辑时需要确保传递 id 和 skuList
      const submitData: ProductFormVO = {
        ...formData,
      };
      // 如果是编辑模式，确保 id 存在
      if (editingRecord && editingRecord.id) {
        submitData.id = editingRecord.id;
      }

      const response = editingRecord ? await updateProduct(submitData) : await createProduct(submitData);

      if (response.code === '200') {
        modal.success({
          content: intl.formatMessage({id: editingRecord ? 'product.message.updateSuccess' : 'product.message.createSuccess'}),
        });
        setModalVisible(false);
        actionRef.current?.reload();
      }
    } catch (error) {
      modal.error({
        title: intl.formatMessage({id: editingRecord ? 'product.message.updateFailed' : 'product.message.createFailed'}),
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * 关闭模态框
   */
  const handleCancel = () => {
    setModalVisible(false);
    setEditingRecord(null);
  };

  /**
   * 导入成功回调
   */
  const handleImportSuccess = () => {
    actionRef.current?.reload();
  };

  return (
    <div style={{
        padding: 24,
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
      }}
    >
        <ProTable<ProductVO>
          columns={columns}
          actionRef={actionRef}
          cardBordered
          request={fetchProductList}
          rowKey="id"
          search={{
            labelWidth: 120,
            collapsed: false,
            style: {
              padding: 16,
              background: '#fafbfc',
              borderRadius: 8,
            },
          }}
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            position: ['bottomCenter'],
          }}
          dateFormatter="string"
          scroll={{ x: 1000, y: 'calc(100vh - 360px)' }}
          options={{
            density: true,
            fullScreen: true,
            reload: true,
            setting: true,
          }}
          toolBarRender={() => [
            <AccessBtnAuth authority={AdminAccess.PRODUCT_LIST_CREATE} key="import">
              <Button
                key="import"
                color="primary"
                variant="outlined"
                icon={<ImportOutlined />}
                onClick={() => setImportModalVisible(true)}
              >
                {intl.formatMessage({ id: 'product.button.import' })}
              </Button>
            </AccessBtnAuth>,
            <AccessBtnAuth authority={AdminAccess.PRODUCT_LIST_CREATE} key="create">
              <Button
                key="create"
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleCreate}
              >
                {intl.formatMessage({ id: 'product.button.create' })}
              </Button>
            </AccessBtnAuth>,
          ]}
        >
        </ProTable>
      <Modal
        title={editingRecord ? intl.formatMessage({id: 'product.modal.editTitle'}) : intl.formatMessage({id: 'product.modal.createTitle'})}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={handleCancel}
        width={1100}
        style={{top: 20}}
        destroyOnHidden
        okText={editingRecord ? intl.formatMessage({id: 'product.button.confirmUpdate'}) : intl.formatMessage({id: 'product.button.confirmCreate'})}
        cancelText={intl.formatMessage({id: 'common.cancel'})}
        confirmLoading={loading}
        centered={false}
        styles={{
          body: {
            maxHeight: 'calc(100vh - 180px)',
            overflowY: 'auto',
          },
        }}
      >
        {modalVisible && <ProductForm ref={formRef} initialValues={editingRecord || undefined}/>}
      </Modal>

      <ProductImportModal
        visible={importModalVisible}
        onCancel={() => setImportModalVisible(false)}
        onSuccess={handleImportSuccess}
      />
    </div>
  );
};

export default ProductList;
