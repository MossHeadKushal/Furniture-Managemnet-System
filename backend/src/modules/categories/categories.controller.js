import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as categoriesService from './categories.service.js';

export const getCategories = asyncHandler(async (req, res) => {
  const activeOnly = req.query.active === 'true';
  const categories = await categoriesService.listCategories({ activeOnly });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Categories fetched successfully',
    data: { categories },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.createCategory(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created successfully',
    data: { category },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.updateCategory(req.params.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Category updated successfully',
    data: { category },
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await categoriesService.deleteCategory(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Category deleted successfully',
  });
});

export const uploadCategoryImage = asyncHandler(async (req, res) => {
  const category = await categoriesService.uploadCategoryImage(req.params.id, req.files);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Category image uploaded successfully',
    data: { category },
  });
});
