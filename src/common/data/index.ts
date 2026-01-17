// @ts-ignore
import {useIntl} from "@umijs/max";

export enum AdminAccess {
  LOGIN = 'LOGIN',
  SUB_ADMIN = 'SUB_ADMIN',

  BANNER = 'BANNER',
  BANNER_LIST = 'BANNER_LIST',
  BANNER_LIST_CREATE = 'BANNER_LIST_CREATE',
  BANNER_LIST_UPDATE = 'BANNER_LIST_UPDATE',
  BANNER_LIST_DELETE = 'BANNER_LIST_DELETE',

  PRODUCT = 'PRODUCT',
  PRODUCT_LIST = 'PRODUCT_LIST',
  PRODUCT_LIST_CREATE = 'PRODUCT_LIST_CREATE',
  PRODUCT_LIST_UPDATE = 'PRODUCT_LIST_UPDATE',
  PRODUCT_LIST_DELETE = 'PRODUCT_LIST_DELETE',

  USER = 'USER',
  USER_LIST = 'USER_LIST',
  USER_LIST_CREATE = 'USER_LIST_CREATE',
  USER_LIST_UPDATE = 'USER_LIST_UPDATE',
  USER_LIST_DELETE = 'USER_LIST_DELETE'
}

export const ADMIN_ACCESS_ALL: AdminAccess[] = Object.keys(AdminAccess)
  .filter((key) => !['SUB_ADMIN', 'LOGIN'].includes(key))
  .map((key) => (AdminAccess as any)[key]
  );


export const AdminRole = {
  BANNER: {
    BANNER_LIST: [
      AdminAccess.BANNER_LIST_CREATE,
      AdminAccess.BANNER_LIST_UPDATE,
      AdminAccess.BANNER_LIST_DELETE,
    ],
  },
  PRODUCT: {
    PRODUCT_LIST: [
      AdminAccess.PRODUCT_LIST_CREATE,
      AdminAccess.PRODUCT_LIST_UPDATE,
      AdminAccess.PRODUCT_LIST_DELETE,
    ],
  },
  USER: {
    USER_LIST: [
      AdminAccess.USER_LIST_CREATE,
      AdminAccess.USER_LIST_UPDATE,
      AdminAccess.USER_LIST_DELETE,
    ],
  },
}

// @ts-ignore
export const convertToTree = (node) => {
  if (typeof node === 'object' && !Array.isArray(node)) {
    const children: any = Object.keys(node).map((key) => ({
      key,
      title: useIntl().formatMessage({id: `authority.${key}`}),
      children: convertToTree(node[key]),
    }));

    return children;
  } else {
    return node.map((item: any) => ({key: item, title: useIntl().formatMessage({id: `authority.${item}`})}));
  }
};

