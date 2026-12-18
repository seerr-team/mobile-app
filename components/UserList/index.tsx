import Alert from '@app/components/Common/Alert';
import Badge from '@app/components/Common/Badge';
import Button from '@app/components/Common/Button';
import CachedImage from '@app/components/Common/CachedImage';
import Checkbox from '@app/components/Common/Checkbox';
import FormikValidateOnChange from '@app/components/Common/FormikValidateOnChange';
import Header from '@app/components/Common/Header';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import Modal from '@app/components/Common/Modal';
import SimpleSelect from '@app/components/Common/SimpleSelect';
import Table from '@app/components/Common/Table';
import TextInput from '@app/components/Common/TextInput';
import TextLink from '@app/components/Common/TextLink';
import ThemedText from '@app/components/Common/ThemedText';
import BulkEditModal from '@app/components/UserList/BulkEditModal';
import PlexImportModal from '@app/components/UserList/PlexImportModal';
import {
  useTopBarHeight,
  useTopBarScrollProps,
} from '@app/context/TopBarContext';
import useDebouncedState from '@app/hooks/useDebouncedState';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import useToasts from '@app/hooks/useToasts';
import type { User } from '@app/hooks/useUser';
import { Permission, UserType, useUser } from '@app/hooks/useUser';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import globalMessages from '@app/utils/globalMessages';
import {
  BarsArrowDown,
  BarsArrowUp,
  ChevronDown,
  ChevronUp,
  InboxArrowDown,
  MagnifyingGlass,
  Pencil,
  UserPlus,
} from '@nandorojo/heroicons/24/solid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MediaServerType } from '@server/constants/server';
import type { UserResultsResponse } from '@server/interfaces/api/userInterfaces';
import { hasPermission } from '@server/lib/permissions';
import axios from 'axios';
import { Link, router, useNavigation } from 'expo-router';
import { Formik } from 'formik';
import { useEffect, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  TVFocusGuideView,
  View,
} from 'react-native';
import useSWRInfinite from 'swr/infinite';
import validator from 'validator';
import * as Yup from 'yup';
import JellyfinImportModal from './JellyfinImportModal';

const messages = getSeerrMessages('components.UserList');

type Sort =
  | 'created'
  | 'updated'
  | 'requests'
  | 'displayname'
  | 'usertype'
  | 'role';
type SortDirection = 'asc' | 'desc';

const columnWidths = {
  select: 'w-14',
  user: 'w-72 flex-grow',
  requests: 'w-32',
  accounttype: 'w-48',
  role: 'w-40',
  created: 'w-44',
  actions: 'w-72',
};

const SortableColumnHeader = ({
  sortKey,
  currentSort,
  sortDirection,
  onSortChange,
  className,
  children,
}: {
  sortKey: Sort;
  currentSort: Sort;
  sortDirection: SortDirection;
  onSortChange: (sortKey: Sort) => void;
  className?: string;
  children: React.ReactNode;
}) => {
  const intl = useIntl();

  const getTooltip = () => {
    if (currentSort === sortKey) {
      return intl.formatMessage(messages.toggleSortDirection, {
        direction:
          sortDirection === 'asc'
            ? intl.formatMessage(messages.descending)
            : intl.formatMessage(messages.ascending),
      });
    }

    switch (sortKey) {
      case 'displayname':
        return intl.formatMessage(messages.sortByUser);
      case 'requests':
        return intl.formatMessage(messages.sortByRequests);
      case 'usertype':
        return intl.formatMessage(messages.sortByType);
      case 'role':
        return intl.formatMessage(messages.sortByRole);
      case 'created':
        return intl.formatMessage(messages.sortByJoined);
      default:
        return intl.formatMessage(messages.sortBy, { field: sortKey });
    }
  };

  return (
    <Table.TH
      className={className}
      onClick={() => onSortChange(sortKey)}
      testID={`column-header-${sortKey}`}
      accessibilityRole="button"
      accessibilityHint={getTooltip()}
    >
      <View className="flex flex-row items-center">
        <ThemedText
          className="flex-shrink text-xs font-medium uppercase leading-4 tracking-wider text-gray-200"
          numberOfLines={1}
        >
          {children}
        </ThemedText>
        {currentSort === sortKey && (
          <View className="ml-1">
            {sortDirection === 'asc' ? (
              <ChevronUp color="#e5e7eb" width={16} height={16} />
            ) : (
              <ChevronDown color="#e5e7eb" width={16} height={16} />
            )}
          </View>
        )}
      </View>
    </Table.TH>
  );
};

const UserList = () => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const topBarHeight = useTopBarHeight();
  const topBarScrollProps = useTopBarScrollProps();
  const navigation = useNavigation();
  const settings = useSettings();
  const { addToast } = useToasts();
  const { user: currentUser, hasPermission: currentHasPermission } = useUser();
  const [currentSort, setCurrentSort] = useState<Sort>('created');
  // The page size select of the web pagination is replaced by automatic
  // pagination, so pages keep the web default size
  const currentPageSize = 10;
  const [searchInput, searchQuery, setSearchInput] = useDebouncedState<string>(
    '',
    300
  );
  // AsyncStorage is async, unlike the web localStorage: wait for the saved
  // filters before fetching (and before saving over them)
  const [filterSettingsRestored, setFilterSettingsRestored] = useState(false);
  // a lingering hasTVPreferredFocus steals focus back on remount
  const [preferFirstItem, setPreferFirstItem] = useState(Platform.isTV);
  const firstItemFocusProps = (index: number) =>
    preferFirstItem && index === 0
      ? {
          hasTVPreferredFocus: true,
          onFocus: () => setPreferFirstItem(false),
        }
      : {};

  const defaultSortDirection = (sortKey: Sort): SortDirection =>
    sortKey === 'requests' || sortKey === 'updated' ? 'desc' : 'asc';

  const [sortDirection, setSortDirection] = useState<SortDirection>(() =>
    defaultSortDirection('created')
  );

  const {
    data,
    error,
    size,
    setSize,
    isValidating,
    mutate: revalidate,
  } = useSWRInfinite<UserResultsResponse>(
    (pageIndex: number, previousPageData: UserResultsResponse | null) => {
      if (!filterSettingsRestored) {
        return null;
      }

      if (previousPageData && pageIndex + 1 > previousPageData.pageInfo.pages) {
        return null;
      }

      return `${serverUrl}/api/v1/user?take=${currentPageSize}&skip=${
        pageIndex * currentPageSize
      }&sort=${currentSort}&sortDirection=${sortDirection}${
        searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''
      }`;
    },
    { keepPreviousData: true, revalidateFirstPage: false }
  );

  useEffect(
    () => navigation.addListener('focus', () => revalidate()),
    [navigation, revalidate]
  );

  const handleSortChange = (sortKey: Sort) => {
    if (currentSort === sortKey) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setCurrentSort(sortKey);
      setSortDirection(defaultSortDirection(sortKey));
    }
  };

  const [isDeleting, setDeleting] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    user?: User;
  }>({
    isOpen: false,
  });
  const [createModal, setCreateModal] = useState<{
    isOpen: boolean;
  }>({
    isOpen: false,
  });
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);

  useEffect(() => {
    AsyncStorage.getItem('ul-filter-settings')
      .then((filterString) => {
        if (filterString) {
          const filterSettings = JSON.parse(filterString);

          setCurrentSort(filterSettings.currentSort);
          if (filterSettings.sortDirection) {
            setSortDirection(filterSettings.sortDirection);
          }
        }
      })
      .catch(() => {
        // Unreadable settings: keep the defaults
      })
      .finally(() => setFilterSettingsRestored(true));
  }, []);

  useEffect(() => {
    if (!filterSettingsRestored) {
      return;
    }

    AsyncStorage.setItem(
      'ul-filter-settings',
      JSON.stringify({
        currentSort,
        currentPageSize,
        sortDirection,
      })
    );
  }, [filterSettingsRestored, currentSort, currentPageSize, sortDirection]);

  const users = useMemo(() => {
    const userIds = new Set<number>();
    return (data ?? [])
      .flatMap((page) => page.results)
      .filter((user) => {
        if (userIds.has(user.id)) {
          return false;
        }
        userIds.add(user.id);
        return true;
      });
  }, [data]);

  const isUserPermsEditable = (userId: number) =>
    userId !== 1 && userId !== currentUser?.id;
  const editableUsers = users.filter((user) => isUserPermsEditable(user.id));
  const visibleSelectedUsers = useMemo(
    () => selectedUsers.filter((id) => users.some((u) => u.id === id)),
    [selectedUsers, users]
  );
  const isAllUsersSelected = () =>
    editableUsers.length > 0 &&
    visibleSelectedUsers.length === editableUsers.length;
  const isUserSelected = (userId: number) => selectedUsers.includes(userId);
  const toggleAllUsers = () => {
    if (!isAllUsersSelected()) {
      setSelectedUsers(editableUsers.map((u) => u.id));
    } else {
      setSelectedUsers([]);
    }
  };
  const toggleUser = (userId: number) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers((users) => users.filter((u) => u !== userId));
    } else {
      setSelectedUsers((users) => [...users, userId]);
    }
  };

  const deleteUser = async () => {
    setDeleting(true);

    try {
      await axios.delete(`${serverUrl}/api/v1/user/${deleteModal.user?.id}`);

      addToast(intl.formatMessage(messages.userdeleted), {
        autoDismiss: true,
        appearance: 'success',
      });
      setDeleteModal({ isOpen: false, user: deleteModal.user });
    } catch {
      addToast(intl.formatMessage(messages.userdeleteerror), {
        autoDismiss: true,
        appearance: 'error',
      });
    } finally {
      setDeleting(false);
      revalidate();
    }
  };

  if (!filterSettingsRestored) {
    return (
      <View className="flex flex-1 items-center justify-center">
        <LoadingSpinner />
      </View>
    );
  }

  const CreateUserSchema = Yup.object().shape({
    username: Yup.string().required(
      intl.formatMessage(messages.validationUsername)
    ),
    email: Yup.string()
      .required()
      .test(
        'email',
        intl.formatMessage(messages.validationEmail),
        (value) => !value || validator.isEmail(value, { require_tld: false })
      ),
    password: Yup.lazy((value) =>
      !value
        ? Yup.string()
        : Yup.string().min(
            8,
            intl.formatMessage(messages.validationpasswordminchars)
          )
    ),
  });

  const isLoadingMore =
    size > 0 && !!data && typeof data[size - 1] === 'undefined' && isValidating;
  const isReachingEnd =
    !!data && (data[data.length - 1]?.pageInfo.pages ?? 0) <= data.length;

  const passwordGenerationEnabled =
    !!settings.currentSettings.applicationUrl &&
    settings.currentSettings.emailEnabled;

  return (
    <>
      <Modal
        show={deleteModal.isOpen}
        onOk={() => deleteUser()}
        okText={
          isDeleting
            ? intl.formatMessage(globalMessages.deleting)
            : intl.formatMessage(globalMessages.delete)
        }
        okDisabled={isDeleting}
        okButtonType="danger"
        onCancel={() =>
          setDeleteModal({ isOpen: false, user: deleteModal.user })
        }
        title={intl.formatMessage(messages.deleteuser)}
        subTitle={deleteModal.user?.displayName}
      >
        <ThemedText>{intl.formatMessage(messages.deleteconfirm)}</ThemedText>
      </Modal>

      {createModal.isOpen && (
        <Formik
          initialValues={{
            username: '',
            email: '',
            password: '',
            genpassword: false,
          }}
          // starts with the create button disabled: on TV, it would otherwise
          // lose the focus when the first validation disables it
          initialErrors={{
            username: intl.formatMessage(messages.validationUsername),
          }}
          validationSchema={CreateUserSchema}
          validateOnChange={false}
          onSubmit={async (values) => {
            try {
              await axios.post(`${serverUrl}/api/v1/user`, {
                username: values.username,
                email: values.email,
                password: values.genpassword ? null : values.password,
              });
              addToast(intl.formatMessage(messages.usercreatedsuccess), {
                appearance: 'success',
                autoDismiss: true,
              });
              setCreateModal({ isOpen: false });
            } catch (e) {
              addToast(
                intl.formatMessage(
                  e?.response?.data?.errors?.includes('USER_EXISTS')
                    ? messages.usercreatedfailedexisting
                    : messages.usercreatedfailed
                ),
                {
                  appearance: 'error',
                  autoDismiss: true,
                }
              );
            } finally {
              revalidate();
            }
          }}
        >
          {({
            errors,
            touched,
            isSubmitting,
            values,
            isValid,
            setFieldValue,
            handleChange,
            handleBlur,
            handleSubmit,
          }) => {
            return (
              <Modal
                show
                title={intl.formatMessage(messages.createlocaluser)}
                onOk={() => handleSubmit()}
                okText={
                  isSubmitting
                    ? intl.formatMessage(messages.creating)
                    : intl.formatMessage(messages.create)
                }
                okDisabled={isSubmitting || !isValid}
                okButtonType="primary"
                onCancel={() => setCreateModal({ isOpen: false })}
              >
                <FormikValidateOnChange />
                {!settings.currentSettings.localLogin && (
                  <Alert
                    title={intl.formatMessage(messages.localLoginDisabled, {
                      strong: (msg: React.ReactNode) => (
                        <ThemedText
                          key="strong"
                          className="font-semibold text-white"
                        >
                          {msg}
                        </ThemedText>
                      ),
                    })}
                    type="warning"
                  />
                )}
                {currentHasPermission(Permission.ADMIN) &&
                  !passwordGenerationEnabled && (
                    <Alert
                      title={intl.formatMessage(
                        messages.passwordinfodescription
                      )}
                      type="info"
                    />
                  )}
                <View className="section">
                  <View className="form-row">
                    <ThemedText className="text-label mb-1 font-bold text-gray-400">
                      {intl.formatMessage(messages.username)}
                      <ThemedText className="label-required ml-1 text-red-500">
                        *
                      </ThemedText>
                    </ThemedText>
                    <View className="form-input-area w-full">
                      <View className="form-input-field">
                        <TextInput
                          onChangeText={handleChange('username')}
                          onBlur={handleBlur('username')}
                          value={values.username}
                          autoCapitalize="none"
                          autoComplete="off"
                        />
                      </View>
                      {errors.username &&
                        touched.username &&
                        typeof errors.username === 'string' && (
                          <ThemedText className="error text-red-500">
                            {errors.username}
                          </ThemedText>
                        )}
                    </View>
                  </View>
                  <View className="form-row">
                    <ThemedText className="text-label mb-1 font-bold text-gray-400">
                      {intl.formatMessage(messages.email)}
                      <ThemedText className="label-required ml-1 text-red-500">
                        *
                      </ThemedText>
                    </ThemedText>
                    <View className="form-input-area w-full">
                      <View className="form-input-field">
                        <TextInput
                          onChangeText={handleChange('email')}
                          onBlur={handleBlur('email')}
                          value={values.email}
                          inputMode="email"
                          autoCapitalize="none"
                          autoComplete="off"
                        />
                      </View>
                      {errors.email &&
                        touched.email &&
                        typeof errors.email === 'string' && (
                          <ThemedText className="error text-red-500">
                            {errors.email}
                          </ThemedText>
                        )}
                    </View>
                  </View>
                  <View
                    className={`form-row ${
                      passwordGenerationEnabled ? '' : 'opacity-50'
                    }`}
                  >
                    <View className="checkbox-label">
                      <ThemedText className="mb-1 font-bold text-gray-400">
                        {intl.formatMessage(messages.autogeneratepassword)}
                      </ThemedText>
                      <ThemedText className="label-tip mb-1 font-medium text-gray-500">
                        {intl.formatMessage(messages.autogeneratepasswordTip)}
                      </ThemedText>
                    </View>
                    <View className="form-input-area">
                      <Checkbox
                        accessibilityLabel={intl.formatMessage(
                          messages.autogeneratepassword
                        )}
                        value={values.genpassword}
                        disabled={!passwordGenerationEnabled}
                        onValueChange={(value) => {
                          setFieldValue('genpassword', value);
                          setFieldValue('password', '');
                        }}
                      />
                    </View>
                  </View>
                  <View
                    className={`form-row ${
                      values.genpassword ? 'opacity-50' : ''
                    }`}
                  >
                    <ThemedText className="text-label mb-1 font-bold text-gray-400">
                      {intl.formatMessage(messages.password)}
                      {!values.genpassword && (
                        <ThemedText className="label-required ml-1 text-red-500">
                          *
                        </ThemedText>
                      )}
                    </ThemedText>
                    <View className="form-input-area w-full">
                      <View className="form-input-field">
                        <TextInput
                          onChangeText={handleChange('password')}
                          onBlur={handleBlur('password')}
                          value={values.password}
                          autoCapitalize="none"
                          autoComplete="new-password"
                          secureTextEntry
                          editable={!values.genpassword}
                        />
                      </View>
                      {errors.password &&
                        touched.password &&
                        typeof errors.password === 'string' && (
                          <ThemedText className="error text-red-500">
                            {errors.password}
                          </ThemedText>
                        )}
                    </View>
                  </View>
                </View>
              </Modal>
            );
          }}
        </Formik>
      )}

      {showBulkEditModal && (
        <BulkEditModal
          onCancel={() => setShowBulkEditModal(false)}
          onComplete={() => {
            setShowBulkEditModal(false);
            revalidate();
          }}
          selectedUserIds={visibleSelectedUsers}
          users={users}
        />
      )}

      {showImportModal &&
        (settings.currentSettings.mediaServerType === MediaServerType.PLEX ? (
          <PlexImportModal
            onCancel={() => setShowImportModal(false)}
            onComplete={() => {
              setShowImportModal(false);
              revalidate();
            }}
          />
        ) : (
          <JellyfinImportModal
            onCancel={() => setShowImportModal(false)}
            onComplete={() => {
              setShowImportModal(false);
              revalidate();
            }}
          >
            {data?.[0]?.pageInfo.results}
          </JellyfinImportModal>
        ))}

      <TVFocusGuideView autoFocus style={{ flex: 1 }}>
        <FlatList
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="pb-4"
          contentContainerStyle={{ paddingTop: topBarHeight }}
          {...topBarScrollProps}
          refreshControl={
            <RefreshControl
              refreshing={false}
              progressViewOffset={topBarHeight}
              onRefresh={() => {
                revalidate();
              }}
              colors={['white']}
              progressBackgroundColor={'black'}
            />
          }
          ListHeaderComponent={
            <View className="flex flex-col justify-between px-2 lg:flex-row lg:items-end">
              <Header>{intl.formatMessage(messages.userlist)}</Header>
              <View className="mx-2 flex flex-col lg:mb-4 lg:mt-4 lg:flex-1">
                <View className="mb-2 flex flex-col justify-between sm:flex-row">
                  <Button
                    className="mb-2 flex flex-row items-center justify-center gap-2 self-stretch sm:mb-0 sm:mr-2 sm:flex-1"
                    buttonType="primary"
                    onClick={() => setCreateModal({ isOpen: true })}
                  >
                    <UserPlus color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {intl.formatMessage(messages.createlocaluser)}
                    </ThemedText>
                  </Button>
                  <Button
                    className="flex flex-row items-center justify-center gap-2 self-stretch sm:flex-1"
                    buttonType="primary"
                    onClick={() => setShowImportModal(true)}
                  >
                    <InboxArrowDown color="#ffffff" width={20} height={20} />
                    <ThemedText>
                      {settings.currentSettings.mediaServerType ===
                      MediaServerType.EMBY
                        ? intl.formatMessage(messages.importfrommediaserver, {
                            mediaServerName: 'Emby',
                          })
                        : settings.currentSettings.mediaServerType ===
                            MediaServerType.PLEX
                          ? intl.formatMessage(messages.importfrommediaserver, {
                              mediaServerName: 'Plex',
                            })
                          : intl.formatMessage(messages.importfrommediaserver, {
                              mediaServerName: 'Jellyfin',
                            })}
                    </ThemedText>
                  </Button>
                </View>
                <View className="mb-2 flex flex-col gap-2 sm:flex-row lg:mb-0">
                  <View className="flex flex-row sm:flex-1">
                    <View className="items-center justify-center rounded-l-md border border-r-0 border-gray-500 bg-gray-800 px-3">
                      <MagnifyingGlass color="#f3f4f6" width={24} height={24} />
                    </View>
                    <View className="flex-1">
                      <TextInput
                        className="h-auto grow rounded-l-none"
                        placeholder={intl.formatMessage(messages.searchUsers)}
                        value={searchInput}
                        onChangeText={setSearchInput}
                        autoCapitalize="none"
                        autoCorrect={false}
                        accessibilityLabel={intl.formatMessage(
                          messages.searchUsers
                        )}
                      />
                    </View>
                  </View>
                  <View className="flex flex-row sm:flex-1">
                    <Button
                      forceClassName="items-center justify-center rounded-l-md border border-r-0 border-gray-500 bg-gray-800 px-3 focus:border-r focus:border-blue-500"
                      onClick={() =>
                        setSortDirection(
                          sortDirection === 'asc' ? 'desc' : 'asc'
                        )
                      }
                      pressableProps={{
                        accessibilityRole: 'button',
                        accessibilityLabel: intl.formatMessage(
                          messages.toggleSortDirectionAria
                        ),
                      }}
                    >
                      {sortDirection === 'asc' ? (
                        <BarsArrowUp color="#f3f4f6" width={24} height={24} />
                      ) : (
                        <BarsArrowDown color="#f3f4f6" width={24} height={24} />
                      )}
                    </Button>
                    <View className="flex-1">
                      <SimpleSelect
                        data={[
                          {
                            label: intl.formatMessage(messages.username),
                            value: 'displayname',
                          },
                          {
                            label: intl.formatMessage(messages.totalrequests),
                            value: 'requests',
                          },
                          {
                            label: intl.formatMessage(messages.accounttype),
                            value: 'usertype',
                          },
                          {
                            label: intl.formatMessage(messages.role),
                            value: 'role',
                          },
                          {
                            label: intl.formatMessage(messages.created),
                            value: 'created',
                          },
                        ]}
                        value={currentSort}
                        onChange={(item) => {
                          // also called when picking the current value, which
                          // would toggle the sort direction
                          if (item.value !== currentSort) {
                            handleSortChange(item.value as Sort);
                          }
                        }}
                        style={{
                          borderRadius: 0,
                          borderTopRightRadius: 6,
                          borderBottomRightRadius: 6,
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </View>
          }
          // always one item: onEndReached isn't called when it changes from 0 to 1
          data={['user-list']}
          keyExtractor={(item) => item}
          renderItem={() =>
            users.length > 0 ? (
              <View className="px-4">
                <Table>
                  <Table.TR>
                    <Table.TH className={columnWidths.select}>
                      {users.length > 1 && (
                        <Checkbox
                          value={isAllUsersSelected()}
                          onValueChange={() => {
                            toggleAllUsers();
                          }}
                        />
                      )}
                    </Table.TH>
                    <SortableColumnHeader
                      sortKey="displayname"
                      currentSort={currentSort}
                      sortDirection={sortDirection}
                      onSortChange={handleSortChange}
                      className={columnWidths.user}
                    >
                      {intl.formatMessage(messages.user)}
                    </SortableColumnHeader>
                    <SortableColumnHeader
                      sortKey="requests"
                      currentSort={currentSort}
                      sortDirection={sortDirection}
                      onSortChange={handleSortChange}
                      className={columnWidths.requests}
                    >
                      {intl.formatMessage(messages.totalrequests)}
                    </SortableColumnHeader>
                    <SortableColumnHeader
                      sortKey="usertype"
                      currentSort={currentSort}
                      sortDirection={sortDirection}
                      onSortChange={handleSortChange}
                      className={columnWidths.accounttype}
                    >
                      {intl.formatMessage(messages.accounttype)}
                    </SortableColumnHeader>
                    <SortableColumnHeader
                      sortKey="role"
                      currentSort={currentSort}
                      sortDirection={sortDirection}
                      onSortChange={handleSortChange}
                      className={columnWidths.role}
                    >
                      {intl.formatMessage(messages.role)}
                    </SortableColumnHeader>
                    <SortableColumnHeader
                      sortKey="created"
                      currentSort={currentSort}
                      sortDirection={sortDirection}
                      onSortChange={handleSortChange}
                      className={columnWidths.created}
                    >
                      {intl.formatMessage(messages.created)}
                    </SortableColumnHeader>
                    <Table.TH className={columnWidths.actions}>
                      {users.length > 1 && (
                        <Button
                          buttonType="warning"
                          className="flex w-full flex-row items-center justify-center gap-2"
                          onClick={() => setShowBulkEditModal(true)}
                          disabled={visibleSelectedUsers.length === 0}
                        >
                          <Pencil color="#ffffff" width={20} height={20} />
                          <ThemedText className="flex-shrink" numberOfLines={1}>
                            {intl.formatMessage(messages.bulkedit)}
                          </ThemedText>
                        </Button>
                      )}
                    </Table.TH>
                  </Table.TR>
                  <Table.TBody>
                    {users.map((user, index) => (
                      <Table.TR
                        key={`user-list-${user.id}`}
                        className={index > 0 ? 'border-t border-gray-700' : ''}
                      >
                        <Table.TD className={columnWidths.select}>
                          {isUserPermsEditable(user.id) && (
                            <Checkbox
                              accessibilityLabel={user.displayName}
                              value={isUserSelected(user.id)}
                              onValueChange={() => {
                                toggleUser(user.id);
                              }}
                            />
                          )}
                        </Table.TD>
                        <Table.TD className={columnWidths.user}>
                          <Link href={`/users/${user.id}`} asChild>
                            <Pressable
                              className="flex max-w-full flex-row items-center"
                              {...firstItemFocusProps(index)}
                            >
                              {({ focused }) => (
                                <>
                                  <CachedImage
                                    type="avatar"
                                    src={user.avatar}
                                    alt=""
                                    style={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: 20,
                                    }}
                                    contentFit="cover"
                                  />
                                  <View className="ml-4 flex-shrink">
                                    <ThemedText
                                      className={`text-base font-bold leading-5 ${
                                        focused
                                          ? 'text-indigo-400'
                                          : 'text-gray-100'
                                      }`}
                                      numberOfLines={1}
                                    >
                                      {user.username ||
                                        user.jellyfinUsername ||
                                        user.plexUsername ||
                                        user.email}
                                    </ThemedText>
                                    {(
                                      user.username ||
                                      user.jellyfinUsername ||
                                      user.plexUsername
                                    )?.toLowerCase() !== user.email && (
                                      <ThemedText
                                        className="text-sm leading-5 text-gray-300"
                                        numberOfLines={1}
                                      >
                                        {user.email}
                                      </ThemedText>
                                    )}
                                  </View>
                                </>
                              )}
                            </Pressable>
                          </Link>
                        </Table.TD>
                        <Table.TD className={columnWidths.requests}>
                          {user.id === currentUser?.id ||
                          currentHasPermission(
                            [
                              Permission.MANAGE_REQUESTS,
                              Permission.REQUEST_VIEW,
                            ],
                            { type: 'or' }
                          ) ? (
                            <TextLink
                              href={`/users/${user.id}/requests`}
                              className="text-sm leading-5 text-gray-100"
                            >
                              {user.requestCount}
                            </TextLink>
                          ) : (
                            <ThemedText className="text-sm leading-5">
                              {user.requestCount}
                            </ThemedText>
                          )}
                        </Table.TD>
                        <Table.TD className={columnWidths.accounttype}>
                          {user.userType === UserType.PLEX ? (
                            <Badge badgeType="warning">
                              {intl.formatMessage(messages.plexuser)}
                            </Badge>
                          ) : user.userType === UserType.LOCAL ? (
                            <Badge badgeType="default">
                              {intl.formatMessage(messages.localuser)}
                            </Badge>
                          ) : user.userType === UserType.EMBY ? (
                            <Badge badgeType="success">
                              {intl.formatMessage(messages.mediaServerUser, {
                                mediaServerName: 'Emby',
                              })}
                            </Badge>
                          ) : user.userType === UserType.JELLYFIN ? (
                            <Badge badgeType="default">
                              {intl.formatMessage(messages.mediaServerUser, {
                                mediaServerName: 'Jellyfin',
                              })}
                            </Badge>
                          ) : null}
                        </Table.TD>
                        <Table.TD className={columnWidths.role}>
                          {user.id === 1
                            ? intl.formatMessage(messages.owner)
                            : hasPermission(Permission.ADMIN, user.permissions)
                              ? intl.formatMessage(messages.admin)
                              : intl.formatMessage(messages.user)}
                        </Table.TD>
                        <Table.TD className={columnWidths.created}>
                          {intl.formatDate(user.createdAt, {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </Table.TD>
                        <Table.TD
                          alignText="right"
                          className={columnWidths.actions}
                        >
                          <View className="flex w-full flex-col gap-1 sm:flex-row sm:gap-2">
                            {/* <Button
                            buttonType="warning"
                            disabled={user.id === 1 && currentUser?.id !== 1}
                            onClick={() =>
                              router.push(
                                '/users/[userId]/settings',
                                `/users/${user.id}/settings`
                              )
                            }
                          > */}
                            {user.id === currentUser?.id && (
                              <Button
                                buttonType="warning"
                                className="items-center self-stretch sm:flex-1"
                                numberOfLines={1}
                                onClick={() => router.push('/profile/settings')}
                              >
                                {intl.formatMessage(globalMessages.edit)}
                              </Button>
                            )}
                            <Button
                              buttonType="danger"
                              className="items-center self-stretch sm:flex-1"
                              numberOfLines={1}
                              disabled={
                                user.id === 1 ||
                                (currentUser?.id !== 1 &&
                                  hasPermission(
                                    Permission.ADMIN,
                                    user.permissions
                                  ))
                              }
                              onClick={() =>
                                setDeleteModal({ isOpen: true, user })
                              }
                            >
                              {intl.formatMessage(globalMessages.delete)}
                            </Button>
                          </View>
                        </Table.TD>
                      </Table.TR>
                    ))}
                  </Table.TBody>
                </Table>
              </View>
            ) : data ? (
              <View className="mt-4 flex w-full flex-col items-center justify-center py-24 text-white">
                <ThemedText className="text-2xl text-gray-400">
                  {intl.formatMessage(globalMessages.noresults)}
                </ThemedText>
              </View>
            ) : !error ? (
              <View className="py-24">
                <LoadingSpinner />
              </View>
            ) : null
          }
          onEndReached={() => {
            if (data && !isLoadingMore && !isReachingEnd && !error) {
              setSize(size + 1);
            }
          }}
          onEndReachedThreshold={0.8}
          ListFooterComponent={
            isLoadingMore ? (
              <View className="py-4">
                <LoadingSpinner />
              </View>
            ) : undefined
          }
        />
      </TVFocusGuideView>
    </>
  );
};

export default UserList;
