import React from "react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="m-4 rounded-[20px] border border-[#f5d8d3] bg-[#fff3f1] p-4 text-[#a55246]">
          Something went wrong. Please refresh once.
        </div>
      );
    }

    return this.props.children;
  }
}
