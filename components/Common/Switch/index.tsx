import { Platform, Switch as RNSwitch, type SwitchProps } from 'react-native';

const IOS_SCALE = 0.7;

const Switch = ({ style, ...props }: SwitchProps) => (
  <RNSwitch
    thumbColor="#ffffff"
    style={[
      Platform.OS === 'ios' && { transform: [{ scale: IOS_SCALE }] },
      style,
    ]}
    {...props}
  />
);

export default Switch;
