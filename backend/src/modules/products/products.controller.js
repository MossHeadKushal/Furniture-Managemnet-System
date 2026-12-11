import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as productsService from './products.service.js';

export const getProducts = asyncHandler(async (req, res) => {
  const result = await productsService.listProducts(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Products fetched successfully',
    data: result,
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await productsService.getProductByIdOrSlug(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product fetched successfully',
    data: { product },
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productsService.createProduct(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Product created successfully',
    data: { product },
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productsService.updateProduct(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product updated successfully',
    data: { product },
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  await productsService.deleteProduct(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product deleted successfully',
  });
});

export const getProductVariants = asyncHandler(async (req, res) => {
  const variants = await productsService.listProductVariants(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product variants fetched successfully',
    data: { variants },
  });
});

export const createProductVariant = asyncHandler(async (req, res) => {
  const variant = await productsService.createVariant(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Variant created successfully',
    data: { variant },
  });
});

export const updateVariant = asyncHandler(async (req, res) => {
  const variant = await productsService.updateVariant(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Variant updated successfully',
    data: { variant },
  });
});

export const deleteVariant = asyncHandler(async (req, res) => {
  await productsService.deleteVariant(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Variant deleted successfully',
  });
});

export const uploadProductImages = asyncHandler(async (req, res) => {
  const images = await productsService.addProductImages(req.params.id, req.files, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Product images uploaded successfully',
    data: { images },
  });
});

export const updateProductImage = asyncHandler(async (req, res) => {
  const image = await productsService.updateProductImage(
    req.params.id,
    req.params.imageId,
    req.body
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product image updated successfully',
    data: { image },
  });
});

export const deleteProductImage = asyncHandler(async (req, res) => {
  await productsService.deleteProductImage(req.params.id, req.params.imageId);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Product image deleted successfully',
  });
});
