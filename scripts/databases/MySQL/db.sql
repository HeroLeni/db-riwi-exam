create database mizushimaprueba;

use mizushimaprueba;

CREATE TABLE clients (
	id_client int auto_increment primary_key,
	customer_name varchar(200),
	customer_email varchar(230) NOT NULL UNIQUE,
	customer_adress varchar(220) NOT NULL
);

CREATE TABLE transactions(
	id_transaction int auto_increment primary key,
	date_transaction DATETIME,
	quantity int(100),
	product_sku varchar(120) NOT NULL UNIQUE,
	Total_price decimal(10,2),
	store_id int,
	client_id int,
	payment_id int
);

CREATE TABLE store(
	id_store int auto_increment primary key,
	name_store varchar(200),
	type_store varchar(230),
	Address_store varchar(220)
);

CREATE TABLE supplier(
	Supplier_ID int auto_increment primary key,
	name_supplier varchar(200),
	email_supplier varchar(200) NOT NULL UNIQUE
);


CREATE TABLE payment(
	id_payment int auto_increment primary key,
	type_payment varchar(200),
	Client_id int,
	processing enum('pending', 'cancelled', 'aprooved'),
	Transaction_id int
);

CREATE TABLE product(
id_product int auto_increment primary key,
name_product varchar(200),
category_product varchar(100),
unit_price DECIMAL (10, 2),
supplier_id int,
store_id int
);

-- Foreign Keys --

ALTER TABLE product
  ADD CONSTRAINT fk_products_category
  FOREIGN KEY (category_id)
  REFERENCES categories(category_id);

ALTER TABLE products
  ADD CONSTRAINT fk_products_supplier
  FOREIGN KEY (supplier_id)
  REFERENCES suppliers(supplier_id);

ALTER TABLE orders
  ADD CONSTRAINT fk_orders_customer
  FOREIGN KEY (customer_id)
  REFERENCES customers(customer_id);

ALTER TABLE order_items
  ADD CONSTRAINT fk_order_items_order
  FOREIGN KEY (order_id)
  REFERENCES orders(order_id);

ALTER TABLE order_items
  ADD CONSTRAINT fk_order_items_product
  FOREIGN KEY (product_id)
  REFERENCES products(product_id);