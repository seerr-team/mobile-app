import { Pressable, Text, type TextProps } from 'react-native';

export type ButtonType = 'primary' | 'success' | 'danger' | 'warning' | 'ghost';

export type ButtonProps = TextProps & {
  onClick: () => void;
  forceClassName?: string;
  buttonType?: ButtonType;
  buttonSize?: 'default' | 'lg' | 'md' | 'sm';
  pressableProps?: React.ComponentProps<typeof Pressable>;
};

export default function Button({
  onClick,
  className,
  disabled,
  forceClassName,
  children,
  buttonType = 'primary',
  buttonSize = 'default',
  pressableProps,
  ...rest
}: ButtonProps) {
  const baseClassName =
    'self-start whitespace-nowrap rounded-md leading-5 transition duration-150 ease-in-out disabled:opacity-50';
  const typeClassNames = {
    primary:
      'border border-indigo-500 bg-indigo-600/80 text-white hover:border-indigo-500 hover:bg-indigo-600/100 focus:border-indigo-200 focus:ring-indigo focus:outline-none active:border-indigo-700 active:bg-opacity-100',
    success:
      'border border-green-500 bg-green-600/80 text-white hover:border-green-500 hover:bg-green-600/100 focus:border-green-200 focus:ring-green-500 focus:outline-none active:border-green-700 active:bg-opacity-100',
    danger:
      'border border-red-500 bg-red-600/80 text-white hover:border-red-500 hover:bg-red-600/100 focus:border-red-200 focus:ring-red-500 focus:outline-none active:border-red-700 active:bg-opacity-100',
    warning:
      'border border-yellow-500 bg-yellow-500/80 text-white hover:border-yellow-400 hover:bg-yellow-500/100 focus:border-yellow-200 focus:ring-yellow-500 focus:outline-none active:border-yellow-700 active:bg-opacity-100',
    ghost:
      'border border-gray-600 bg-gray-800/80 text-white hover:border-gray-200 focus:border-gray-100 focus:ring-indigo active:border-gray-100',
  };
  const sizeClassNames = {
    sm: 'px-2.5 py-1.5 text-xs',
    lg: 'px-6 py-3 text-base',
    md: 'px-4 py-2 text-sm',
    default: 'px-4 py-2 text-sm',
  };
  const buttonClassName =
    forceClassName ||
    `${baseClassName} ${typeClassNames[buttonType]} ${sizeClassNames[buttonSize]} ${className}`;

  const hasTextWeightClass = className
    ?.trim()
    .split(/\s+/g)
    .some((c) =>
      c.match(
        /^(\S+:)?font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)/
      )
    );

  return (
    <Pressable
      onPress={onClick}
      className={buttonClassName}
      disabled={disabled}
      {...pressableProps}
    >
      {typeof children === 'string' ? (
        <Text
          style={[
            hasTextWeightClass ? {} : { fontWeight: 'normal' },
            rest.style,
          ]}
          className="inline-flex items-center justify-center text-white"
          {...rest}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}
