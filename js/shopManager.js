export default class ShopManager {
  constructor() {
    this.products = new Map();
    this.initProducts();
  }

  initProducts() {
    for (const [quantity, price] of [[1, 200], [5, 900], [10, 1600]]) {
      const id = 'hint_' + quantity;
      this.products.set(id, {
        id, itemId: 'hint', quantity, price,
        name: '提示 × ' + quantity, description: '高亮目标，每局限用 1～3 次'
      });
    }
  }

  init(coinManager, itemManager) {
    this.coinManager = coinManager;
    this.itemManager = itemManager;
  }

  getProduct(productId) {
    return this.products.get(productId);
  }

  getAllProducts() {
    return Array.from(this.products.values());
  }

  canBuy(productId) {
    const product = this.products.get(productId);
    if (!product) return false;

    return this.coinManager.hasEnoughCoins(product.price);
  }

  buy(productId) {
    const product = this.products.get(productId);
    if (!product) return { success: false, reason: 'product_not_found' };

    if (!this.coinManager.hasEnoughCoins(product.price)) {
      return { success: false, reason: 'not_enough_coins' };
    }

    const spent = this.coinManager.spendCoins(product.price);
    if (!spent) {
      return { success: false, reason: 'spend_failed' };
    }

    const added = this.itemManager.addItem(product.itemId, product.quantity);
    if (!added) {
      this.coinManager.addCoins(product.price);
      return { success: false, reason: 'add_item_failed' };
    }

    return { 
      success: true, 
      product: product,
      coinsSpent: product.price,
      itemsAdded: product.quantity
    };
  }

  getProductPrice(productId) {
    const product = this.products.get(productId);
    return product ? product.price : 0;
  }

  getProductsByItem(itemId) {
    return this.getAllProducts().filter(p => p.itemId === itemId);
  }
}
