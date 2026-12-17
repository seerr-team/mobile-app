import Button from '@app/components/Common/Button';
import TextLink from '@app/components/Common/TextLink';
import ThemedText from '@app/components/Common/ThemedText';
import { issueOptions } from '@app/components/IssueModal/constants';
import { useUser } from '@app/hooks/useUser';
import {
  Calendar,
  ExclamationTriangle,
  Eye,
  User,
} from '@nandorojo/heroicons/24/solid';
import type Issue from '@server/entity/Issue';
import { router } from 'expo-router';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

interface IssueBlockProps {
  issue: Issue;
}

const IssueBlock = ({ issue }: IssueBlockProps) => {
  const { user } = useUser();
  const intl = useIntl();
  const issueOption = issueOptions.find(
    (opt) => opt.issueType === issue.issueType
  );

  if (!issueOption) {
    return null;
  }

  return (
    <View className="px-4 py-3">
      <View className="flex flex-row items-center justify-between">
        <View className="mr-6 min-w-0 flex-1">
          <View className="flex flex-row flex-nowrap items-center">
            <ExclamationTriangle
              className="mr-1.5 flex-shrink-0"
              width={20}
              height={20}
              color="#d1d5db"
            />
            <ThemedText
              className="flex-shrink text-sm leading-5 text-gray-300"
              numberOfLines={1}
            >
              {intl.formatMessage(issueOption.name)}
            </ThemedText>
          </View>
          <View className="white mb-1 flex flex-row flex-nowrap items-center">
            <User
              className="mr-1.5 min-w-0 flex-shrink-0"
              width={20}
              height={20}
              color="#d1d5db"
            />
            <TextLink
              href={
                issue.createdBy.id === user?.id
                  ? '/profile'
                  : `/users/${issue.createdBy.id}`
              }
              className="flex-shrink text-sm font-semibold leading-5 text-gray-100"
            >
              {issue.createdBy.displayName}
            </TextLink>
          </View>
          <View className="white mb-1 flex flex-row flex-nowrap items-center">
            <Calendar
              className="mr-1.5 min-w-0 flex-shrink-0"
              width={20}
              height={20}
              color="#d1d5db"
            />
            <ThemedText
              className="flex-shrink text-sm leading-5 text-gray-300"
              numberOfLines={1}
            >
              {intl.formatDate(issue.createdAt, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </ThemedText>
          </View>
        </View>
        <View className="ml-2 flex flex-shrink-0 flex-row flex-wrap">
          <Button
            buttonType="primary"
            onClick={() => router.push(`/issues/${issue.id}`)}
          >
            <Eye color="#ffffff" width={20} height={20} />
          </Button>
        </View>
      </View>
    </View>
  );
};

export default IssueBlock;
