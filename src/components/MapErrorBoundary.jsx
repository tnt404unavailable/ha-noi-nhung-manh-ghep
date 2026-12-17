import { Component } from 'react';

export default class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className={`w-full ${this.props.heightClass || 'h-[320px]'} rounded-md border border-[#E6E6E3] bg-[#F7F7F5] flex items-center justify-center p-6 text-center`}
        >
          <div className="max-w-sm space-y-1.5">
            <p className="text-sm font-semibold text-[#1D1D1B]">
              Không thể khởi tạo khung bản đồ WebGL
            </p>
            <p className="text-xs text-[#666660]">
              Trình duyệt hoặc thiết bị hiện tại chưa hỗ trợ hiển thị bản đồ tương tác.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
