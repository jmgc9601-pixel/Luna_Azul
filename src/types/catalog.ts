export type SampleType = 'real_work' | 'inspiration_model';

export interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  public_url: string;
  is_primary: boolean;
  display_order: number;
}

export interface Product {
  id: string;
  category_id: string;
  category?: Category;
  name: string;
  description: string;
  features: string[];
  sample_type: SampleType;
  is_published: boolean;
  is_featured: boolean;
  images: ProductImage[];
  created_at: string;
  updated_at: string;
}

export interface ProductFormValues {
  name: string;
  category_id: string;
  sample_type: SampleType;
  description: string;
  features: string[];
  is_published: boolean;
  is_featured: boolean;
}

export interface ContactFormPayload {
  name: string;
  phone: string;
  email: string;
  category: string;
  city: string;
  message: string;
}
