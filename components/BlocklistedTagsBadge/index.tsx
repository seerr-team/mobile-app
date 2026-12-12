import Badge from '@app/components/Common/Badge';
// import Tooltip from '@app/components/Common/Tooltip';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { Tag as TagIcon } from '@nandorojo/heroicons/20/solid';
// import type { BlocklistItem } from '@server/interfaces/api/blocklistInterfaces';
// import type { Keyword } from '@server/models/common';
// import axios from 'axios';
// import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

const messages = getSeerrMessages('components.Settings');

// interface BlocklistedTagsBadgeProps {
//   data: BlocklistItem;
// }

const BlocklistedTagsBadge = (/* { data }: BlocklistedTagsBadgeProps */) => {
  // const [tagNamesBlocklistedFor, setTagNamesBlocklistedFor] =
  //   useState<string>('Loading...');
  const intl = useIntl();

  // useEffect(() => {
  //   if (!data.blocklistedTags) {
  //     return;
  //   }

  //   const keywordIds = data.blocklistedTags.slice(1, -1).split(',');
  //   Promise.all(
  //     keywordIds.map(async (keywordId) => {
  //       const { data } = await axios.get<Keyword | null>(
  //         `${serverUrl}/api/v1/keyword/${keywordId}`
  //       );
  //       return data?.name || `[Invalid: ${keywordId}]`;
  //     })
  //   ).then((keywords) => {
  //     setTagNamesBlocklistedFor(keywords.join(', '));
  //   });
  // }, [data.blocklistedTags, serverUrl]);

  return (
    // <Tooltip
    //   content={tagNamesBlocklistedFor}
    //   tooltipConfig={{ followCursor: false }}
    // >
    <Badge
      badgeType="dark"
      className="items-center border border-red-500 !text-red-400"
    >
      <View className="h-2 justify-center pr-1">
        <TagIcon color="#f87171" width={14} height={14} />
      </View>
      {intl.formatMessage(messages.blocklistedTagsText)}
    </Badge>
    // </Tooltip>
  );
};

export default BlocklistedTagsBadge;
