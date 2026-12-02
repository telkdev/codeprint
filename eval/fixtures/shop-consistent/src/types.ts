export interface Product {
  id: string
  name: string
  image: string
  price: number
  currency: string
}

export interface CartLine {
  productId: string
  name: string
  price: number
  quantity: number
}

export interface Address {
  name: string
  street: string
  city: string
}
