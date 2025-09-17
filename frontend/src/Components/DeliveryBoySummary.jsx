import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Select, Button, Table, Card, message } from 'antd';
import { FilePdfOutlined, FileExcelOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import axios from 'axios';
import ReactDatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const { Option } = Select;

const DeliveryBoySummary = () => {
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(new Date());
  const [shift, setShift] = useState('morning');
  const [summaryData, setSummaryData] = useState([]);
  const [shifts, setShifts] = useState(['morning', 'evening']);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const formattedDate = dayjs(date).format('YYYY-MM-DD');
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/dailyreport/delivery-boy-summary/${formattedDate}/${shift}`
      );

      if (response.data.success) {
        const processedData = response.data.data.map(item => ({
          ...item,
          total_500ml: parseInt(item.total_500ml) || 0,
          total_1l: parseInt(item.total_1l) || 0,
          total_milk: parseFloat(item.total_milk) || 0,
          total_customers: parseInt(item.total_customers) || 0,
        }));
        setSummaryData(processedData);
      } else {
        message.warning(response.data.message || 'No data found');
        setSummaryData([]);
      }
    } catch (error) {
      console.error('Error fetching summary:', error);
      message.error('Failed to fetch delivery boy summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [date, shift]);

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      summaryData.map(item => ({
        'Delivery Boy': item.delivery_boy,
        'Shift': shift,
        'Date': dayjs(date).format('YYYY-MM-DD'),
        '500ml Bottles': item.total_500ml,
        '1L Bottles': item.total_1l,
        'Total Milk (Liters)': item.total_milk,
        'Total Customers': item.total_customers,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Delivery Summary');
    XLSX.writeFile(wb, `Delivery_Summary_${dayjs(date).format('YYYY-MM-DD')}_${shift}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Delivery Boy Summary', 105, 15, { align: 'center' });
    doc.setFontSize(10);
    doc.text(`Date: ${dayjs(date).format('YYYY-MM-DD')} | Shift: ${shift.charAt(0).toUpperCase() + shift.slice(1)}`, 105, 22, { align: 'center' });

    const tableColumn = ['Delivery Boy', '500ml Bottles', '1L Bottles', 'Total Milk (Liters)', 'Total Customers'];
    const tableRows = summaryData.map(item => [
      item.delivery_boy,
      item.total_500ml,
      item.total_1l,
      item.total_milk.toFixed(2),
      item.total_customers,
    ]);

    // Calculate totals
    const total500ml = summaryData.reduce((sum, i) => sum + i.total_500ml, 0);
    const total1l = summaryData.reduce((sum, i) => sum + i.total_1l, 0);
    const totalMilk = summaryData.reduce((sum, i) => sum + i.total_milk, 0).toFixed(2);
    const totalCustomers = summaryData.reduce((sum, i) => sum + i.total_customers, 0);

    tableRows.push(['Total', total500ml, total1l, totalMilk, totalCustomers]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      theme: 'grid',
      headStyles: { fillColor: [220, 220, 220], textColor: 0 },
      styles: { fontSize: 10, halign: 'center' },
    });

    doc.save(`Delivery_Boy_Summary_${dayjs(date).format('YYYY-MM-DD')}_${shift}.pdf`);
  };

  const columns = [
    {
      title: 'Delivery Boy',
      dataIndex: 'delivery_boy',
      align: 'center',
    },
    {
      title: '500ml Bottles',
      dataIndex: 'total_500ml',
      align: 'center',
    },
    {
      title: '1L Bottles',
      dataIndex: 'total_1l',
      align: 'center',
    },
    {
      title: 'Total Milk (Liters)',
      dataIndex: 'total_milk',
      align: 'center',
      render: value => value.toFixed(2),
    },
    {
      title: 'Total Customers',
      dataIndex: 'total_customers',
      align: 'center',
    },
  ];

  return (
    <div className="container-fluid" style={{ padding: '1rem' }}>
      <Card
        title="Delivery Boy Summary"
        extra={
          <div className="d-flex gap-2 no-print" style={{ gap: '8px' }}>
            <Button 
              type="primary" 
              icon={<FilePdfOutlined />} 
              onClick={exportToPDF}
              disabled={summaryData.length === 0}
            >
              Export PDF
            </Button>
            <Button 
              type="primary" 
              icon={<FileExcelOutlined />} 
              onClick={exportToExcel}
              disabled={summaryData.length === 0}
              style={{ backgroundColor: '#1d6f42', borderColor: '#1d6f42' }}
            >
              Export Excel
            </Button>
          </div>
        }
      >
        <div className="row mb-3 no-print" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 280px', minWidth: 280 }}>
            <label className="form-label">Date</label>
            <ReactDatePicker
              selected={date}
              onChange={setDate}
              dateFormat="yyyy-MM-dd"
              className="form-control"
              maxDate={new Date()}
              wrapperClassName="w-100"
            />
          </div>
          <div style={{ flex: '1 1 280px', minWidth: 280 }}>
            <label className="form-label">Shift</label>
            <Select
              className="w-100"
              value={shift}
              onChange={setShift}
            >
              {shifts.map(s => (
                <Option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Option>
              ))}
            </Select>
          </div>
          <div style={{ flex: '1 1 140px', minWidth: 140, display: 'flex', alignItems: 'flex-end' }}>
            <Button 
              type="primary" 
              icon={<SearchOutlined />} 
              onClick={fetchSummary}
              loading={loading}
              style={{ width: '100%' }}
            >
              Search
            </Button>
          </div>
        </div>

        <Table
          columns={columns}
          dataSource={summaryData}
          rowKey="delivery_boy"
          pagination={false}
          loading={loading}
          bordered
          summary={() => {
            const total500ml = summaryData.reduce((sum, item) => sum + item.total_500ml, 0);
            const total1l = summaryData.reduce((sum, item) => sum + item.total_1l, 0);
            const totalMilk = summaryData.reduce((sum, item) => sum + item.total_milk, 0);
            const totalCustomers = summaryData.reduce((sum, item) => sum + item.total_customers, 0);
            return (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} align="center"><strong>Total</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="center"><strong>{total500ml}</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="center"><strong>{total1l}</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="center"><strong>{totalMilk.toFixed(2)}</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="center"><strong>{totalCustomers}</strong></Table.Summary.Cell>
              </Table.Summary.Row>
            );
          }}
        />
      </Card>
    </div>
  );
};

export default DeliveryBoySummary;
