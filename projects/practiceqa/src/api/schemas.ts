import { z } from '@qa/core';

/**
 * Contrats de la Practice API (tirés de son OpenAPI /openapi.json).
 * Les objets sont stricts : un champ inattendu — un mot de passe qui fuit, par exemple — fait échouer le contrat.
 */
export const CategorySchema = z.enum(['electronics', 'books', 'home', 'fashion', 'sports']);
export type Category = z.infer<typeof CategorySchema>;

export const UserSchema = z
  .object({
    id: z.number().int().positive(),
    username: z.string(),
    name: z.string(),
    email: z.email(),
    role: z.enum(['admin', 'customer']),
  })
  .strict();

export const LoginResponseSchema = z
  .object({
    token: z.string().regex(/^[a-f0-9]{48}$/),
    tokenType: z.literal('Bearer'),
    expiresIn: z.number().int().positive(),
    user: UserSchema,
  })
  .strict();

export const ProductSchema = z
  .object({
    id: z.number().int().positive(),
    sku: z.string().regex(/^[A-Z]{2,5}-\d{3,6}$/),
    name: z.string().min(2),
    category: CategorySchema,
    price: z.number().positive(),
    stock: z.number().int().min(0),
    rating: z.number().min(0).max(5),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict();
export type Product = z.infer<typeof ProductSchema>;

export const ProductPageSchema = z
  .object({
    data: z.array(ProductSchema),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(1),
  })
  .strict();
export type ProductPage = z.infer<typeof ProductPageSchema>;

export const OrderItemSchema = z
  .object({
    productId: z.number().int(),
    name: z.string(),
    quantity: z.number().int().min(1),
    unitPrice: z.number(),
    lineTotal: z.number(),
  })
  .strict();

export const OrderSchema = z
  .object({
    id: z.number().int().positive(),
    userId: z.number().int().positive(),
    items: z.array(OrderItemSchema).min(1),
    total: z.number(),
    status: z.enum(['PLACED', 'SHIPPED', 'CANCELLED']),
    createdAt: z.iso.datetime(),
  })
  .strict();
export type Order = z.infer<typeof OrderSchema>;

export const UserListSchema = z.object({ data: z.array(UserSchema), total: z.number().int() }).strict();

export const ErrorSchema = z
  .object({
    error: z
      .object({
        code: z.string(),
        message: z.string(),
        details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
      })
      .strict(),
  })
  .strict();
export type ApiError = z.infer<typeof ErrorSchema>;

export type LoginResponse = z.infer<typeof LoginResponseSchema>;
export type ProductInput = Partial<Pick<Product, 'sku' | 'name' | 'category' | 'price' | 'stock' | 'rating'>> &
  Record<string, unknown>;
