import { userApi } from '@/api/modules/user';

import { DEFAULT_AVATAR, resolveImage } from '@/utils/image';

export const profileApi = {
  async getProfile() {
    const [me, signCount] = await Promise.all([
      userApi.getMe(),
      userApi.getSignCount().catch(() => 0)
    ]);

    return {
      profile: {
        id: me?.id,
        avatar: resolveImage(me?.icon, DEFAULT_AVATAR),
        nickname: me?.nickName || '未登录用户'
      },
      menus: [
        { title: '我的收藏', value: 0 },
        { title: '连续签到', value: signCount || 0 },
        { title: '我的评论', value: 0 }
      ],
      entries: ['地址管理', '设置', '联系客服']
    };
  }
};
