import { Hash, QrCode as QrCodeIcon, Share2 } from 'lucide-react';
import { useState } from 'react';
import Button from '../../../../components/_core/button/Button';
import Drawer from '../../../../components/_core/drawer/Drawer';
import PinCodeInput from '../../../../components/_core/pin-code-input/PinCodeInput';
import QrCode from '../../../../components/_core/qr-code/QrCode';
import SegmentGroup from '../../../../components/_core/segment-group/SegmentGroup';
import type { SegmentOption } from '../../../../components/_core/segment-group/types';
import type { PIN } from '../../../../lib/pin';
import styles from './ShareSessionDrawer.module.css';

type ShareView = 'pin' | 'qr';

const shareViewOptions: SegmentOption[] = [
  { value: 'pin', label: 'PIN', icon: Hash },
  { value: 'qr', label: 'QR', icon: QrCodeIcon },
];

type ShareSessionDrawerProps = {
  pin: PIN;
  /** The link the QR code opens: the session page itself. */
  url: string;
  onClose: () => void;
};

export function ShareSessionDrawer({ pin, url, onClose }: Readonly<ShareSessionDrawerProps>) {
  const [view, setView] = useState<ShareView>('pin');

  return (
    <Drawer
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title="Sdílet relaci"
      titleIcon={Share2}
    >
      <SegmentGroup
        aria-label="Způsob sdílení relace"
        options={shareViewOptions}
        value={view}
        onValueChange={(value) => setView(value as ShareView)}
      />

      <div className={styles.shareView}>
        {view === 'pin' ? (
          <PinCodeInput
            value={pin}
            readOnly
            showLabel={false}
          />
        ) : (
          <QrCode value={url} />
        )}
      </div>

      <div className={styles.actions}>
        <Button
          type="button"
          label="Zavřít"
          onClick={onClose}
        />
      </div>
    </Drawer>
  );
}
