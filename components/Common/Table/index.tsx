import ThemedText from '@app/components/Common/ThemedText';
import { withProperties } from '@app/utils/typeHelpers';
import type { PressableProps } from 'react-native';
import { Pressable, ScrollView, View } from 'react-native';

type TBodyProps = {
  children: React.ReactNode;
};

const TBody = ({ children }: TBodyProps) => {
  return <View className="bg-gray-800">{children}</View>;
};

type TRProps = {
  className?: string;
  children: React.ReactNode;
};

const TR = ({ children, className }: TRProps) => {
  return (
    <View className={`flex flex-row items-stretch ${className ?? ''}`}>
      {children}
    </View>
  );
};

const isText = (children: React.ReactNode) =>
  typeof children === 'string' || typeof children === 'number';

type THProps = Omit<PressableProps, 'children' | 'onPress'> & {
  onClick?: () => void;
  children?: React.ReactNode;
};

const TH = ({ children, className, onClick, ...props }: THProps) => {
  const style = ['flex justify-center px-4 py-3 bg-gray-500'];

  if (className) {
    style.push(className);
  }

  const content = isText(children) ? (
    <ThemedText
      className="flex-shrink text-left text-xs font-medium uppercase leading-4 tracking-wider text-gray-200"
      numberOfLines={1}
    >
      {children}
    </ThemedText>
  ) : (
    children
  );

  if (!onClick) {
    return <View className={style.join(' ')}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onClick}
      className={`${style.join(' ')} focus:bg-gray-400 active:bg-gray-400`}
      {...props}
    >
      {content}
    </Pressable>
  );
};

type TDProps = {
  alignText?: 'left' | 'center' | 'right';
  noPadding?: boolean;
  className?: string;
  children?: React.ReactNode;
};

const TD = ({
  children,
  alignText = 'left',
  noPadding,
  className,
}: TDProps) => {
  const style = ['flex justify-center'];

  switch (alignText) {
    case 'left':
      style.push('items-start');
      break;
    case 'center':
      style.push('items-center');
      break;
    case 'right':
      style.push('items-end');
      break;
  }

  if (!noPadding) {
    style.push('px-4 py-4');
  }

  if (className) {
    style.push(className);
  }

  return (
    <View className={style.join(' ')}>
      {isText(children) ? (
        <ThemedText className="text-sm leading-5 text-white">
          {children}
        </ThemedText>
      ) : (
        children
      )}
    </View>
  );
};

type TableProps = {
  children: React.ReactNode;
};

const Table = ({ children }: TableProps) => {
  return (
    <View className="flex flex-col">
      <View className="-mx-4 my-2 md:mx-0 lg:mx-0">
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="min-w-full py-2"
        >
          <View className="min-w-full overflow-hidden rounded-lg bg-gray-800 shadow md:mx-0 lg:mx-0">
            {children}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

export default withProperties(Table, { TH, TBody, TR, TD });
