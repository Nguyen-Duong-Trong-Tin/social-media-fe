import { Button, Spin } from "antd";

interface AskingScreenProps {
  onCancel: () => void;
}

function AskingScreen({ onCancel }: AskingScreenProps) {
  return (
    <>
      <Spin size="large" />
      <h1 className="m-0 text-2xl font-normal">Đang yêu cầu tham gia…</h1>
      <p role="status" className="m-0 text-[#5f6368]">
        Bạn sẽ vào khi có người cho phép
      </p>
      <Button size="large" shape="round" onClick={onCancel}>
        Huỷ
      </Button>
    </>
  );
}

export default AskingScreen;
