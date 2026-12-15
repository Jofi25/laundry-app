// Label yang tampil untuk nilai yang tersimpan di database. Nilai di database sendiri tidak berubah.
const labels = {
    admin: 'Admin',
    karyawan: 'Employee',
    belum_lunas: 'Unpaid',
    dp: 'Deposit',
    lunas: 'Paid',
    cash: 'Cash',
    qris: 'QRIS',
    belum_diproses: 'Not Started',
    diproses: 'In Progress',
    siap_diambil: 'Ready for Pickup',
    sudah_diambil: 'Picked Up',
    kilogram: 'By Weight',
    satuan: 'By Item',
    aktif: 'Active',
    nonaktif: 'Inactive',
};

module.exports = (value) => labels[value] || value;
