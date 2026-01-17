/**
 * 商品表单组件
 */
import React, { useEffect, useImperativeHandle, forwardRef, useState } from 'react';
import { Form, Input, InputNumber, Select, Switch, Row, Col, Button, Tabs, App } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import type { ProductFormVO } from '@/services/product/types';
import { Editor, Toolbar } from '@wangeditor/editor-for-react';
import type { IDomEditor, IEditorConfig, IToolbarConfig } from '@wangeditor/editor';
import { uploadFile } from '@/services/upload';
import ImgUpload from '@/components/ImgUpload';
import '@wangeditor/editor/dist/css/style.css';
import './index.less';

const { TextArea } = Input;
const { Option } = Select;

export interface ProductFormRef {
  getValues: () => Promise<ProductFormVO>;
  setValues: (values: Partial<ProductFormVO>) => void;
  resetFields: () => void;
}

interface ProductFormProps {
  initialValues?: Partial<ProductFormVO>;
}

const ProductForm = forwardRef<ProductFormRef, ProductFormProps>(({ initialValues }, ref) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [form] = Form.useForm<ProductFormVO>();

  // wangEditor 状态
  const [editor, setEditor] = useState<IDomEditor | null>(null);
  const [html, setHtml] = useState('');

  // 校验 specsJson 是否为合法的 JSON
  const validateSpecsJson = async (_: any, value: string) => {
    if (!value) {
      return Promise.resolve();
    }
    try {
      JSON.parse(value);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(intl.formatMessage({ id: 'product.form.specsPlaceholder' })));
    }
  };

  // 编辑器配置
  const editorConfig: Partial<IEditorConfig> = {
    placeholder: intl.formatMessage({ id: 'product.form.detailPlaceholder' }),
    MENU_CONF: {
      uploadImage: {
        // 自定义上传
        async customUpload(file: File, insertFn: any) {
          try {
            const response = await uploadFile(file);
            const url = response.data;
            insertFn(url, file.name, url);
          } catch (error) {
            message.error(intl.formatMessage({ id: 'product.message.uploadFailed' }));
          }
        },
        // 限制图片大小
        maxFileSize: 5 * 1024 * 1024, // 5M
        // 限制图片类型
        allowedFileTypes: ['image/*'],
        // 最多上传数量
        maxNumberOfFiles: 10,
      },
    },
  };

  const toolbarConfig: Partial<IToolbarConfig> = {
    excludeKeys: ['uploadVideo', 'insertVideo'],
  };

  // 组件销毁时销毁编辑器
  useEffect(() => {
    return () => {
      if (editor) {
        editor.destroy();
        setEditor(null);
      }
    };
  }, [editor]);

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

  // 监听商品编号变化，自动更新 SKU 编码
  const handleProductCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newProductCode = e.target.value;
    const currentSkuList = form.getFieldValue('skuList') || [];
    if (currentSkuList.length > 0) {
      const updatedSkuList = generateSkuCodes(newProductCode, currentSkuList);
      form.setFieldValue('skuList', updatedSkuList);
    }
  };

  useImperativeHandle(ref, () => ({
    getValues: async () => {
      try {
        const values = await form.validateFields();
        // 确保富文本内容被包含
        if (html) {
          values.detail = html;
        }
        // 将 images 数组转换为 JSON 字符串（后端期望的是 JSON 字符串）
        if (values.images && Array.isArray(values.images)) {
          values.images = JSON.stringify(values.images);
        }
        // 确保 SKU 编码已生成
        if (values.skuList && Array.isArray(values.skuList)) {
          values.skuList = generateSkuCodes(values.productCode || 'P', values.skuList);
        }
        return values;
      } catch (error) {
        throw error;
      }
    },
    setValues: (values) => {
      form.setFieldsValue(values);
    },
    resetFields: () => {
      form.resetFields();
    },
  }));

  useEffect(() => {
    if (initialValues) {
      const formValues = {
        ...initialValues,
      };
      // 将 images JSON 字符串转换为数组
      if (initialValues.images && typeof initialValues.images === 'string') {
        try {
          formValues.images = JSON.parse(initialValues.images);
        } catch (error) {
          formValues.images = [];
        }
      }
      // 确保 skuList 存在（如果没有则为空数组）
      if (!formValues.skuList || formValues.skuList.length === 0) {
        formValues.skuList = [];
      } else {
        // 转换 SkuVO 到 SkuFormVO 格式
        formValues.skuList = initialValues.skuList?.map((sku: any) => ({
          id: sku.id,
          productId: sku.productId,
          skuCode: sku.skuCode,
          name: sku.name,
          weight: sku.weight,
          specsJson: sku.specsJson,
          stock: sku.stock,
          sort: sku.sort,
        })) || [];
      }
      form.setFieldsValue(formValues);
      // 设置富文本内容
      setHtml(initialValues.detail || '');
    } else {
      setHtml('');
    }
  }, [initialValues, form]);

  return (
    <div className="productFormWrapper">
      <Form form={form} layout="vertical" size="middle" className="productForm">
        <Tabs
          defaultActiveKey="basic"
          size="small"
          className="formTabs"
          items={[
            {
              key: 'basic',
              label: intl.formatMessage({ id: 'product.form.basicInfo' }),
              children: (
                <div className="tabContent">
                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item
                        name="name"
                        label={intl.formatMessage({ id: 'product.form.name' })}
                        rules={[{ required: true, message: intl.formatMessage({ id: 'product.form.nameRequired' }) }]}
                      >
                        <Input size="middle" placeholder={intl.formatMessage({ id: 'product.form.namePlaceholder' })} />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name="productCode"
                        label={intl.formatMessage({ id: 'product.form.productCode' })}
                      >
                        <Input
                          size="middle"
                          placeholder={intl.formatMessage({ id: 'product.form.productCodePlaceholder' })}
                          onChange={handleProductCodeChange}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={16}>
                    <Col span={8}>
                      <Form.Item 
                        name="categoryId" 
                        label={intl.formatMessage({ id: 'product.form.categoryId' })}
                        rules={[{ required: true, message: intl.formatMessage({ id: 'product.form.categoryIdRequired' }) }]}
                      >
                        <InputNumber size="middle" style={{ width: '100%' }} placeholder={intl.formatMessage({ id: 'product.form.categoryIdPlaceholder' })} />
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item name="status" label={intl.formatMessage({ id: 'product.form.status' })} initialValue={0}>
                        <Select size="middle">
                          <Option value={0}>{intl.formatMessage({ id: 'product.status.off' })}</Option>
                          <Option value={1}>{intl.formatMessage({ id: 'product.status.on' })}</Option>
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item name="sort" label={intl.formatMessage({ id: 'product.form.sort' })} initialValue={0}>
                        <InputNumber size="middle" style={{ width: '100%' }} placeholder={intl.formatMessage({ id: 'product.form.sortPlaceholder' })} />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item name="subTitle" label={intl.formatMessage({ id: 'product.form.subTitle' })}>
                    <Input size="middle" placeholder={intl.formatMessage({ id: 'product.form.subTitlePlaceholder' })} />
                  </Form.Item>

                  <Form.Item name="description" label={intl.formatMessage({ id: 'product.form.description' })}>
                    <TextArea size="middle" rows={2} placeholder={intl.formatMessage({ id: 'product.form.descriptionPlaceholder' })} />
                  </Form.Item>

                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item
                        name="mainImage"
                        label={intl.formatMessage({ id: 'product.form.mainImage' })}
                      >
                        <ImgUpload maxCount={1} accept="image/*" />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name="images"
                        label={intl.formatMessage({ id: 'product.form.images' })}
                      >
                        <ImgUpload maxCount={9} accept="image/*" />
                      </Form.Item>
                    </Col>
                  </Row>
                </div>
              ),
            },
            {
              key: 'sku',
              label: intl.formatMessage({ id: 'product.form.skuInfo' }),
              children: (
                <div className="tabContent">
                  <Form.List name="skuList">
                    {(fields, { add, remove }) => (
                      <>
                        {fields.map(({ key, name, ...restField }) => (
                          <div key={key} className="skuCard">
                            <div className="skuCardHeader">
                              <span className="skuTitle">
                                {intl.formatMessage({ id: 'product.form.sku' })} {name + 1}
                              </span>
                              <Button
                                type="text"
                                danger
                                size="small"
                                icon={<MinusCircleOutlined />}
                                onClick={() => remove(name)}
                              >
                                {intl.formatMessage({ id: 'common.delete' })}
                              </Button>
                            </div>
                            <Row gutter={12}>
                              <Col span={8}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'skuCode']}
                                  label={intl.formatMessage({ id: 'product.form.skuCode' })}
                                >
                                  <Input size="middle" placeholder={intl.formatMessage({ id: 'product.form.skuCodePlaceholder' })} />
                                </Form.Item>
                              </Col>
                              <Col span={8}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'name']}
                                  label={intl.formatMessage({ id: 'product.form.skuName' })}
                                >
                                  <Input size="middle" placeholder={intl.formatMessage({ id: 'product.form.skuNamePlaceholder' })} />
                                </Form.Item>
                              </Col>
                              <Col span={8}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'weight']}
                                  label={intl.formatMessage({ id: 'product.form.weight' })}
                                >
                                  <InputNumber size="middle" style={{ width: '100%' }} placeholder={intl.formatMessage({ id: 'product.form.weightPlaceholder' })} />
                                </Form.Item>
                              </Col>
                            </Row>

                            <Row gutter={12}>
                              <Col span={8}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'stock']}
                                  label={intl.formatMessage({ id: 'product.form.stock' })}
                                  initialValue={0}
                                >
                                  <InputNumber size="middle" style={{ width: '100%' }} min={0} placeholder={intl.formatMessage({ id: 'product.form.stockPlaceholder' })} />
                                </Form.Item>
                              </Col>
                              <Col span={8}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'sort']}
                                  label={intl.formatMessage({ id: 'product.form.sort' })}
                                  initialValue={0}
                                >
                                  <InputNumber size="middle" style={{ width: '100%' }} placeholder={intl.formatMessage({ id: 'product.form.sortPlaceholder' })} />
                                </Form.Item>
                              </Col>
                              <Col span={8}>
                                <Form.Item
                                  {...restField}
                                  name={[name, 'specsJson']}
                                  label={intl.formatMessage({ id: 'product.form.specsJson' })}
                                  rules={[{ validator: validateSpecsJson }]}
                                >
                                  <Input size="middle" placeholder={intl.formatMessage({ id: 'product.form.specsJsonPlaceholder' })} />
                                </Form.Item>
                              </Col>
                            </Row>
                          </div>
                        ))}
                        <Button
                          type="dashed"
                          onClick={() => {
                            if (fields.length >= 50) {
                              message.error('SKU数量不能超过50个');
                              return;
                            }
                            // 自动生成新SKU的编码
                            const productCode = form.getFieldValue('productCode') || 'P';
                            const newIndex = fields.length + 1;
                            const skuIndex = newIndex.toString().padStart(2, '0');
                            const newSkuCode = `${productCode}-${skuIndex}`;
                            
                            add({
                              skuCode: newSkuCode,
                              name: '',
                              weight: 0,
                              stock: 0,
                              sort: 0,
                              specsJson: '',
                            });
                          }}
                          block
                          icon={<PlusOutlined />}
                        >
                          {intl.formatMessage({ id: 'product.form.addSku' })}
                        </Button>
                      </>
                    )}
                  </Form.List>
                </div>
              ),
            },
            {
              key: 'more',
              label: intl.formatMessage({ id: 'product.form.moreInfo' }),
              children: (
                <div className="tabContent">
                  <Form.Item
                    name="detail"
                    label={intl.formatMessage({ id: 'product.form.detail' })}
                    tooltip={intl.formatMessage({ id: 'product.form.detailTooltip' })}
                  >
                    <div style={{ border: '1px solid #d9d9d9', borderRadius: '8px', overflow: 'hidden' }}>
                      <Toolbar
                        editor={editor}
                        defaultConfig={toolbarConfig}
                        mode="default"
                        style={{ borderBottom: '1px solid #e8e8e8', backgroundColor: '#fafafa' }}
                      />
                      <Editor
                        defaultConfig={editorConfig}
                        value={html}
                        onCreated={setEditor}
                        onChange={(editor) => {
                          const newHtml = editor.getHtml();
                          setHtml(newHtml);
                          form.setFieldValue('detail', newHtml);
                        }}
                        mode="default"
                        style={{ height: 400, overflowY: 'hidden' }}
                      />
                    </div>
                  </Form.Item>
                </div>
              ),
            },
          ]}
        />
      </Form>
    </div>
  );
});

ProductForm.displayName = 'ProductForm';

export default ProductForm;
