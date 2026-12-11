import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as usersService from './users.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await usersService.getUserProfile(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile fetched successfully',
    data: { profile },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await usersService.updateUserProfile(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: { profile },
  });
});
