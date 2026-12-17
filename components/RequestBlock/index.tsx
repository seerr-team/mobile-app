import Badge from '@app/components/Common/Badge';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import ThemedText from '@app/components/Common/ThemedText';
import Tooltip from '@app/components/Common/Tooltip';
import RequestModal from '@app/components/RequestModal';
import useRequestOverride from '@app/hooks/useRequestOverride';
import useServerUrl from '@app/hooks/useServerUrl';
import { useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import {
  Calendar,
  Check,
  Eye,
  Pencil,
  Trash,
  User,
  XMark,
} from '@nandorojo/heroicons/24/solid';
import { MediaRequestStatus } from '@server/constants/media';
import type { MediaRequest } from '@server/entity/MediaRequest';
import axios from 'axios';
import { Link } from 'expo-router';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import { mutate } from 'swr';

const messages = getSeerrMessages('components.RequestBlock');

interface RequestBlockProps {
  request: MediaRequest;
  onUpdate?: () => void;
}

const RequestBlock = ({ request, onUpdate }: RequestBlockProps) => {
  const serverUrl = useServerUrl();
  const { user } = useUser();
  const intl = useIntl();
  const [isUpdating, setIsUpdating] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const { profile, rootFolder, server, languageProfile } =
    useRequestOverride(request);

  const updateRequest = async (type: 'approve' | 'decline'): Promise<void> => {
    setIsUpdating(true);
    await axios.post(`${serverUrl}/api/v1/request/${request.id}/${type}`);

    if (onUpdate) {
      onUpdate();
      mutate(`${serverUrl}/api/v1/request/count`);
    }
    setIsUpdating(false);
  };

  const deleteRequest = async () => {
    setIsUpdating(true);
    await axios.delete(`${serverUrl}/api/v1/request/${request.id}`);

    if (onUpdate) {
      onUpdate();
      mutate(`${serverUrl}/api/v1/request/count`);
    }

    setIsUpdating(false);
  };

  return (
    <View>
      <RequestModal
        show={showEditModal}
        tmdbId={request.media.tmdbId}
        type={request.type}
        is4k={request.is4k}
        editRequest={request}
        onCancel={() => setShowEditModal(false)}
        onComplete={() => {
          if (onUpdate) {
            onUpdate();
          }
          setShowEditModal(false);
        }}
      />
      <View className="px-4 py-3">
        <View className="flex flex-row items-center justify-between">
          <View className="mr-6 min-w-0 flex-1">
            <View className="white mb-1 flex flex-row flex-nowrap">
              <View className="flex flex-shrink flex-row items-center">
                <Tooltip content={intl.formatMessage(messages.requestedby)}>
                  <User
                    className="mr-1.5 min-w-0 flex-shrink-0"
                    width={20}
                    height={20}
                    color="#d1d5db"
                  />
                </Tooltip>
                <Link
                  href={
                    request.requestedBy.id === user?.id
                      ? '/profile'
                      : `/users/${request.requestedBy.id}`
                  }
                  asChild
                >
                  <Pressable className="flex flex-shrink flex-row items-center">
                    {({ focused }) => (
                      <>
                        <View className="mr-1">
                          <CachedImage
                            type="avatar"
                            src={request.requestedBy.avatar}
                            alt=""
                            style={{ width: 20, height: 20, borderRadius: 10 }}
                          />
                        </View>
                        <ThemedText
                          className={`flex-shrink text-sm font-semibold leading-5 ${
                            focused ? 'text-indigo-400' : 'text-gray-100'
                          }`}
                          numberOfLines={1}
                        >
                          {request.requestedBy.displayName}
                        </ThemedText>
                      </>
                    )}
                  </Pressable>
                </Link>
              </View>
            </View>
            {request.modifiedBy && (
              <View className="flex flex-row flex-nowrap">
                <View className="flex flex-shrink flex-row items-center">
                  <Tooltip
                    content={intl.formatMessage(messages.lastmodifiedby)}
                  >
                    <Eye
                      className="mr-1.5 flex-shrink-0"
                      width={20}
                      height={20}
                      color="#d1d5db"
                    />
                  </Tooltip>
                  <Link
                    href={
                      request.modifiedBy.id === user?.id
                        ? '/profile'
                        : `/users/${request.modifiedBy.id}`
                    }
                    asChild
                  >
                    <Pressable className="flex flex-shrink flex-row items-center">
                      {({ focused }) => (
                        <>
                          <View className="mr-1">
                            <CachedImage
                              type="avatar"
                              src={request.modifiedBy?.avatar ?? ''}
                              alt=""
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: 10,
                              }}
                            />
                          </View>
                          <ThemedText
                            className={`flex-shrink text-sm font-semibold leading-5 ${
                              focused ? 'text-indigo-400' : 'text-gray-100'
                            }`}
                            numberOfLines={1}
                          >
                            {request.modifiedBy?.displayName}
                          </ThemedText>
                        </>
                      )}
                    </Pressable>
                  </Link>
                </View>
              </View>
            )}
          </View>
          <View className="ml-2 flex flex-shrink-0 flex-row flex-wrap">
            {request.status === MediaRequestStatus.PENDING && (
              <>
                <Tooltip content={intl.formatMessage(messages.approve)}>
                  <Button
                    buttonType="success"
                    className="mr-1"
                    onClick={() => updateRequest('approve')}
                    disabled={isUpdating}
                  >
                    <Check color="#ffffff" width={16} height={16} />
                  </Button>
                </Tooltip>
                <Tooltip content={intl.formatMessage(messages.decline)}>
                  <Button
                    buttonType="danger"
                    className="mr-1"
                    onClick={() => updateRequest('decline')}
                    disabled={isUpdating}
                  >
                    <XMark color="#ffffff" width={20} height={20} />
                  </Button>
                </Tooltip>
                <Tooltip content={intl.formatMessage(messages.edit)}>
                  <Button
                    buttonType="warning"
                    onClick={() => setShowEditModal(true)}
                    disabled={isUpdating}
                  >
                    <Pencil color="#ffffff" width={16} height={16} />
                  </Button>
                </Tooltip>
              </>
            )}
            {request.status !== MediaRequestStatus.PENDING && (
              <Tooltip content={intl.formatMessage(messages.delete)}>
                <Button
                  buttonType="danger"
                  onClick={() => deleteRequest()}
                  disabled={isUpdating}
                >
                  <Trash color="#ffffff" width={16} height={16} />
                </Button>
              </Tooltip>
            )}
          </View>
        </View>
        <View className="mt-2 sm:flex-row sm:justify-between">
          <View className="sm:flex-row">
            <View className="mr-6 flex flex-row items-center">
              {request.is4k && (
                <View className="mr-1">
                  <Badge badgeType="warning">4K</Badge>
                </View>
              )}
              {request.status === MediaRequestStatus.APPROVED && (
                <Badge badgeType="success">
                  {intl.formatMessage(globalMessages.approved)}
                </Badge>
              )}
              {request.status === MediaRequestStatus.DECLINED && (
                <Badge badgeType="danger">
                  {intl.formatMessage(globalMessages.declined)}
                </Badge>
              )}
              {request.status === MediaRequestStatus.PENDING && (
                <Badge badgeType="warning">
                  {intl.formatMessage(globalMessages.pending)}
                </Badge>
              )}
              {request.status === MediaRequestStatus.FAILED && (
                <Badge badgeType="danger">
                  {intl.formatMessage(globalMessages.failed)}
                </Badge>
              )}
              {request.status === MediaRequestStatus.COMPLETED && (
                <Badge badgeType="success">
                  {intl.formatMessage(globalMessages.completed)}
                </Badge>
              )}
            </View>
          </View>
          <View className="mt-2 flex flex-row items-center sm:mt-0">
            <Tooltip content={intl.formatMessage(messages.requestdate)}>
              <Calendar
                className="mr-1.5 flex-shrink-0"
                width={20}
                height={20}
                color="#d1d5db"
              />
            </Tooltip>
            <Tooltip
              content={intl.formatDate(request.createdAt, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
              })}
            >
              <ThemedText className="text-sm leading-5 text-gray-300">
                {intl.formatDate(request.createdAt, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </ThemedText>
            </Tooltip>
          </View>
        </View>
        {(request.seasons ?? []).length > 0 && (
          <View className="mt-2 flex flex-col">
            <ThemedText className="mb-1 text-sm font-medium text-gray-300">
              {intl.formatMessage(messages.seasons, {
                seasonCount: request.seasons.length,
              })}
            </ThemedText>
            <View className="flex flex-row flex-wrap">
              {request.seasons.map((season) => (
                <View key={`season-${season.id}`} className="mb-1 mr-2">
                  <Badge>
                    {season.seasonNumber === 0
                      ? intl.formatMessage(globalMessages.specials)
                      : season.seasonNumber}
                  </Badge>
                </View>
              ))}
            </View>
          </View>
        )}
        {(server || profile || rootFolder || languageProfile) && (
          <>
            <ThemedText className="mb-1 mt-4 text-sm text-gray-300">
              {intl.formatMessage(messages.requestoverrides)}
            </ThemedText>
            <View className="rounded-md bg-gray-800 px-2">
              {server && (
                <View className="flex flex-row justify-between px-1 py-2">
                  <ThemedText className="text-xs font-bold text-gray-300">
                    {intl.formatMessage(messages.server)}
                  </ThemedText>
                  <ThemedText className="text-xs text-gray-300">
                    {server}
                  </ThemedText>
                </View>
              )}
              {profile && (
                <View
                  className={`flex flex-row justify-between px-1 py-2 ${
                    server ? 'border-t border-gray-700' : ''
                  }`}
                >
                  <ThemedText className="text-xs font-bold text-gray-300">
                    {intl.formatMessage(messages.profilechanged)}
                  </ThemedText>
                  <ThemedText className="text-xs text-gray-300">
                    {profile}
                  </ThemedText>
                </View>
              )}
              {rootFolder && (
                <View
                  className={`flex flex-row justify-between px-1 py-2 ${
                    server || profile ? 'border-t border-gray-700' : ''
                  }`}
                >
                  <ThemedText className="mr-2 text-xs font-bold text-gray-300">
                    {intl.formatMessage(messages.rootfolder)}
                  </ThemedText>
                  <ThemedText className="flex-shrink text-xs text-gray-300">
                    {rootFolder}
                  </ThemedText>
                </View>
              )}
              {languageProfile && (
                <View
                  className={`flex flex-row justify-between px-1 py-2 ${
                    server || profile || rootFolder
                      ? 'border-t border-gray-700'
                      : ''
                  }`}
                >
                  <ThemedText className="mr-2 text-xs font-bold text-gray-300">
                    {intl.formatMessage(messages.languageprofile)}
                  </ThemedText>
                  <ThemedText className="text-xs text-gray-300">
                    {languageProfile}
                  </ThemedText>
                </View>
              )}
            </View>
          </>
        )}
      </View>
    </View>
  );
};

export default RequestBlock;
