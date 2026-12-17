import ToastContainer from '@app/components/ToastContainer';
import type { ModalProps } from 'react-native';
import { Modal } from 'react-native';

// put the toast inside the modal to stay above the modal content
const NativeModal = ({ children, ...props }: ModalProps) => (
  <Modal {...props}>
    {children}
    <ToastContainer modalVisible={props.visible ?? true} />
  </Modal>
);

export default NativeModal;
