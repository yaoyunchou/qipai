import {
  Button,
  DatePicker,
  Input,
  InputNumber,
  Layout,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { api, type OrderItem } from "../api/client";
import { can, PagePerm } from "../auth/pagePermissions";
import AppHeader from "../components/AppHeader";
import { useMe } from "../hooks/useMe";

const { Content } = Layout;
const { RangePicker } = DatePicker;

export default function OrdersPage() {
  const { me, loading: meLoading } = useMe();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"ALL" | "OPEN" | "CLOSED">("ALL");
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);

  const [resetting, setResetting] = useState(false);

  // 超管改价（含已归档订单，用于误按基本价结账后的更正）
  const [priceOrder, setPriceOrder] = useState<OrderItem | null>(null);
  const [priceValue, setPriceValue] = useState<number | null>(null);
  const [priceNote, setPriceNote] = useState("");
  const [priceSaving, setPriceSaving] = useState(false);

  const openPriceEdit = (order: OrderItem) => {
    setPriceOrder(order);
    setPriceValue(Number(order.actual_price));
    setPriceNote("");
  };

  const submitPriceEdit = async () => {
    if (!priceOrder) return;
    if (priceValue === null || Number.isNaN(priceValue) || priceValue < 0) {
      message.warning("请填写正确的实收金额");
      return;
    }
    setPriceSaving(true);
    try {
      await api<OrderItem>(`/api/v1/orders/${priceOrder.id}/actual-price`, {
        method: "PATCH",
        body: JSON.stringify({
          actual_price: priceValue.toFixed(2),
          note: priceNote.trim() || null,
        }),
      });
      message.success("实收金额已更新");
      setPriceOrder(null);
      load();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "修改失败");
    } finally {
      setPriceSaving(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (status !== "ALL") params.set("status", status);
      if (dateRange?.[0]) params.set("start", dateRange[0].format("YYYY-MM-DD"));
      if (dateRange?.[1]) params.set("end", dateRange[1].format("YYYY-MM-DD"));
      const data = await api<OrderItem[]>(`/api/v1/orders?${params}`);
      setOrders(data);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [status, dateRange]);

  useEffect(() => {
    if (me) load();
  }, [me, load]);

  const resetOperations = () => {
    Modal.confirm({
      title: "运营数据重置",
      content:
        "将清除所有订单、报销单、陪玩记录、借钱记录、基准价变更记录及报销附件，账号、台位、门店配置与审批授权将保留。此操作不可恢复，确认继续？",
      okText: "确认重置",
      okType: "danger",
      cancelText: "取消",
      onOk: async () => {
        setResetting(true);
        try {
          const res = await api<{
            deleted_orders: number;
            deleted_expense_claims: number;
            deleted_price_logs: number;
            deleted_play_companion: number;
            deleted_loan_records: number;
          }>("/api/v1/orders/reset-operations", { method: "POST" });
          message.success(
            `已清除：订单 ${res.deleted_orders} 条、报销 ${res.deleted_expense_claims} 条、陪玩 ${res.deleted_play_companion} 条、借还 ${res.deleted_loan_records} 条、基准价记录 ${res.deleted_price_logs} 条`
          );
          load();
        } catch (e) {
          message.error(e instanceof Error ? e.message : "重置失败");
          throw e;
        } finally {
          setResetting(false);
        }
      },
    });
  };

  if (meLoading) return null;

  const columns: ColumnsType<OrderItem> = [
    { title: "单号", dataIndex: "order_no", width: 140 },
    { title: "台位", dataIndex: "table_name", width: 80 },
    { title: "原价", dataIndex: "base_price", width: 80, render: (v) => `¥${v}` },
    { title: "实收", dataIndex: "actual_price", width: 80, render: (v) => `¥${v}` },
    {
      title: "状态",
      dataIndex: "status",
      width: 80,
      render: (v: OrderItem["status"]) => (
        <Tag color={v === "OPEN" ? "orange" : "default"}>{v === "OPEN" ? "进行中" : "已归档"}</Tag>
      ),
    },
    { title: "开单人", dataIndex: "opened_by_name", width: 100 },
    {
      title: "开单时间",
      dataIndex: "opened_at",
      width: 160,
      render: (v: string) => dayjs(v).format("YYYY-MM-DD HH:mm"),
    },
    {
      title: "清台时间",
      dataIndex: "closed_at",
      width: 160,
      render: (v: string | null) => (v ? dayjs(v).format("YYYY-MM-DD HH:mm") : "-"),
    },
    { title: "备注", dataIndex: "remark", ellipsis: true },
  ];

  if (can(me?.role, PagePerm.OrderAdjustPrice)) {
    columns.push({
      title: "操作",
      key: "actions",
      width: 90,
      render: (_: unknown, row: OrderItem) =>
        row.status === "CLOSED" ? (
          <Button size="small" onClick={() => openPriceEdit(row)}>
            改价
          </Button>
        ) : (
          <Typography.Text type="secondary">-</Typography.Text>
        ),
    });
  }

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <AppHeader title="订单明细" />
      <Content style={{ padding: 24 }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <Select
            value={status}
            style={{ width: 120 }}
            onChange={setStatus}
            options={[
              { label: "全部", value: "ALL" },
              { label: "进行中", value: "OPEN" },
              { label: "已归档", value: "CLOSED" },
            ]}
          />
          <RangePicker value={dateRange} onChange={(v) => setDateRange(v)} allowClear />
          {can(me?.role, PagePerm.OrderReset) && (
            <Button danger loading={resetting} onClick={resetOperations}>
              运营数据重置
            </Button>
          )}
        </Space>
        <Table rowKey="id" loading={loading} columns={columns} dataSource={orders} scroll={{ x: 960 }} />
      </Content>

      <Modal
        open={!!priceOrder}
        title={`修改实收金额 · ${priceOrder?.order_no ?? ""}`}
        okText="保存"
        cancelText="取消"
        confirmLoading={priceSaving}
        onOk={submitPriceEdit}
        onCancel={() => setPriceOrder(null)}
        destroyOnClose
      >
        <Space direction="vertical" size={12} style={{ width: "100%" }}>
          <Typography.Text type="secondary">
            台位 {priceOrder?.table_name ?? "-"}｜原价 ¥{priceOrder?.base_price}｜当前实收 ¥
            {priceOrder?.actual_price}
          </Typography.Text>
          <div>
            <div style={{ marginBottom: 4 }}>新实收金额</div>
            <InputNumber
              min={0}
              precision={2}
              prefix="¥"
              style={{ width: "100%" }}
              value={priceValue}
              onChange={(v) => setPriceValue(v)}
            />
          </div>
          <div>
            <div style={{ marginBottom: 4 }}>改价说明（可选，会追加到订单备注）</div>
            <Input.TextArea
              rows={2}
              maxLength={200}
              value={priceNote}
              onChange={(e) => setPriceNote(e.target.value)}
              placeholder="例如：误按基本价清台，实际应收 300"
            />
          </div>
        </Space>
      </Modal>
    </Layout>
  );
}
