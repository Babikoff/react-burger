//TODO: возможно, что этот модуль должнен быть в другом каталоге. Напр. ./common
export interface IOrderCardOptions {
  showOrderStatus: boolean;
  linkToUrl: string;
}

export interface IOrderListOptions {
  orderCardOptions: IOrderCardOptions;
}
